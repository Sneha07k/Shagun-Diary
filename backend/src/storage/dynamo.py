"""Single-table DynamoDB storage.

Everything a household owns lives under one partition key, so one Query reads
a whole ledger and no household can ever see another's data:

    PK                  SK                          item
    HH#<hh>             META                        household name, invite code
    HH#<hh>             MEMBER#<user>               a person in the household
    HH#<hh>             FAMILY#<family_id>          a Family + version counter
    HH#<hh>             ENTRY#<iso time>#<id>       one confirmed envelope
    HH#<hh>             SESSION#<session_id>        a recording awaiting review
    USER#<user>         HH                          which household a user is in
    INVITE#<code>       INVITE                      invite code -> household

Families carry a `version` number. Every update says "only if the version is
still N", so when two people in a household edit the same family at once the
second write fails loudly (ConflictError) instead of silently overwriting.
"""

import json
import os
import secrets
import uuid
from dataclasses import asdict, fields
from datetime import datetime, timezone
from decimal import Decimal
from typing import Any, Optional

from models import Family

FAMILY_FIELDS = {f.name for f in fields(Family)}
INVITE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"  # no 0/O, 1/I/L: easy to read aloud


class NotFoundError(LookupError):
    pass


class ConflictError(RuntimeError):
    """Someone else changed this item first; reload and try again."""


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds")


def new_id(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:12]}"


def _plain(value: Any) -> Any:
    """DynamoDB returns numbers as Decimal; turn them back into int/float."""
    if isinstance(value, Decimal):
        return int(value) if value == value.to_integral_value() else float(value)
    if isinstance(value, list):
        return [_plain(v) for v in value]
    if isinstance(value, dict):
        return {k: _plain(v) for k, v in value.items()}
    return value


def _strip_keys(item: dict) -> dict:
    return {k: v for k, v in _plain(item).items() if k not in ("PK", "SK")}


def family_from_item(item: dict) -> Family:
    data = _strip_keys(item)
    return Family(**{k: v for k, v in data.items() if k in FAMILY_FIELDS})


class Store:
    def __init__(self, table=None):
        if table is None:
            import boto3
            # DYNAMODB_ENDPOINT points at DynamoDB Local for Plan B; empty in AWS.
            dynamodb = boto3.resource("dynamodb", endpoint_url=os.environ.get("DYNAMODB_ENDPOINT") or None)
            table = dynamodb.Table(os.environ["TABLE_NAME"])
        self.table = table

    # ---------- low level ----------

    def _query_prefix(self, pk: str, sk_prefix: str) -> list[dict]:
        from boto3.dynamodb.conditions import Key

        items, kwargs = [], {"KeyConditionExpression": Key("PK").eq(pk) & Key("SK").begins_with(sk_prefix)}
        while True:
            page = self.table.query(**kwargs)
            items.extend(page.get("Items", []))
            if "LastEvaluatedKey" not in page:
                return items
            kwargs["ExclusiveStartKey"] = page["LastEvaluatedKey"]

    def _get(self, pk: str, sk: str) -> Optional[dict]:
        return self.table.get_item(Key={"PK": pk, "SK": sk}).get("Item")

    def _put_new(self, item: dict) -> None:
        """Put that fails instead of overwriting an existing item."""
        try:
            self.table.put_item(Item=item, ConditionExpression="attribute_not_exists(PK)")
        except self.table.meta.client.exceptions.ConditionalCheckFailedException as err:
            raise ConflictError(f"{item['PK']} {item['SK']} already exists") from err

    # ---------- households & members ----------

    def household_of(self, user_id: str) -> Optional[str]:
        item = self._get(f"USER#{user_id}", "HH")
        return item["household_id"] if item else None

    def create_household(self, user_id: str, name: str, email: Optional[str] = None) -> dict:
        if self.household_of(user_id):
            raise ConflictError("you are already in a household")
        household_id = new_id("hh")
        code = "".join(secrets.choice(INVITE_ALPHABET) for _ in range(6))
        meta = {"PK": f"HH#{household_id}", "SK": "META", "household_id": household_id,
                "name": name, "invite_code": code, "created_by": user_id, "created_at": now_iso()}
        self._put_new(meta)
        self._put_new({"PK": f"INVITE#{code}", "SK": "INVITE", "household_id": household_id})
        self._add_member(household_id, user_id, email)
        return _strip_keys(meta)

    def join_household(self, user_id: str, invite_code: str, email: Optional[str] = None) -> dict:
        if self.household_of(user_id):
            raise ConflictError("you are already in a household")
        invite = self._get(f"INVITE#{invite_code.strip().upper()}", "INVITE")
        if not invite:
            raise NotFoundError("invite code not found")
        self._add_member(invite["household_id"], user_id, email)
        return self.get_household(invite["household_id"])

    def _add_member(self, household_id: str, user_id: str, email: Optional[str]) -> None:
        self._put_new({"PK": f"USER#{user_id}", "SK": "HH", "household_id": household_id})
        self.table.put_item(Item={"PK": f"HH#{household_id}", "SK": f"MEMBER#{user_id}",
                                  "user_id": user_id, "email": email or "", "joined_at": now_iso()})

    def get_household(self, household_id: str) -> dict:
        meta = self._get(f"HH#{household_id}", "META")
        if not meta:
            raise NotFoundError("household not found")
        members = [_strip_keys(m) for m in self._query_prefix(f"HH#{household_id}", "MEMBER#")]
        return {**_strip_keys(meta), "members": members}

    # ---------- families ----------

    def list_families(self, household_id: str) -> list[Family]:
        return [family_from_item(i) for i in self._query_prefix(f"HH#{household_id}", "FAMILY#")]

    def get_family_item(self, household_id: str, family_id: str) -> dict:
        item = self._get(f"HH#{household_id}", f"FAMILY#{family_id}")
        if not item:
            raise NotFoundError(f"family {family_id} not found")
        return _strip_keys(item)

    def get_family(self, household_id: str, family_id: str) -> tuple[Family, int]:
        item = self.get_family_item(household_id, family_id)
        return family_from_item(item), item["version"]

    def create_family(self, household_id: str, family: Family, user_id: str) -> Family:
        self._put_new({"PK": f"HH#{household_id}", "SK": f"FAMILY#{family.family_id}",
                       **asdict(family), "version": 1, "created_by": user_id, "created_at": now_iso()})
        return family

    def update_family(self, household_id: str, family: Family, expected_version: int) -> int:
        """Overwrite a family only if nobody changed it since we read `expected_version`."""
        try:
            self.table.put_item(
                Item={"PK": f"HH#{household_id}", "SK": f"FAMILY#{family.family_id}",
                      **asdict(family), "version": expected_version + 1, "updated_at": now_iso()},
                ConditionExpression="version = :v",
                ExpressionAttributeValues={":v": expected_version},
            )
        except self.table.meta.client.exceptions.ConditionalCheckFailedException as err:
            raise ConflictError(f"family {family.family_id} was changed by someone else") from err
        return expected_version + 1

    # ---------- entries ----------

    def add_entry(self, household_id: str, entry: dict, user_id: str) -> dict:
        entry_id, created_at = new_id("ent"), now_iso()
        item = {"PK": f"HH#{household_id}", "SK": f"ENTRY#{created_at}#{entry_id}",
                **{k: v for k, v in entry.items() if v is not None},
                "entry_id": entry_id, "created_by": user_id, "created_at": created_at}
        self.table.put_item(Item=item)
        return _strip_keys(item) | {"sk": item["SK"]}

    def list_entries(self, household_id: str, family_id: Optional[str] = None) -> list[dict]:
        items = self._query_prefix(f"HH#{household_id}", "ENTRY#")
        out = [_strip_keys(i) | {"sk": i["SK"]} for i in items]
        return [e for e in out if family_id is None or e.get("family_id") == family_id]

    def merge_families(self, household_id: str, keep: Family, keep_version: int,
                       gone: Family, gone_version: int) -> Family:
        """Move every entry of `gone` onto `keep` and delete `gone`, all-or-nothing."""
        entries = self.list_entries(household_id, gone.family_id)
        if len(entries) > 97:  # DynamoDB transactions hold at most 100 items
            raise ConflictError("too many entries to merge in one go")
        merged = Family(**{**asdict(keep),
                           "given_names": sorted(set(keep.given_names) | set(gone.given_names)),
                           "aliases": sorted(set(keep.aliases) | set(gone.aliases)),
                           "surname": keep.surname or gone.surname,
                           "locality": keep.locality or gone.locality,
                           "relation": keep.relation or gone.relation,
                           "linked_to": keep.linked_to or gone.linked_to})
        pk = f"HH#{household_id}"
        # The resource's client converts plain Python values to DynamoDB types itself.
        client, table = self.table.meta.client, self.table.name
        ops = [
            {"Put": {"TableName": table,
                     "Item": {"PK": pk, "SK": f"FAMILY#{keep.family_id}", **asdict(merged),
                              "version": keep_version + 1, "updated_at": now_iso()},
                     "ConditionExpression": "version = :v", "ExpressionAttributeValues": {":v": keep_version}}},
            {"Delete": {"TableName": table, "Key": {"PK": pk, "SK": f"FAMILY#{gone.family_id}"},
                        "ConditionExpression": "version = :v", "ExpressionAttributeValues": {":v": gone_version}}},
        ]
        ops += [{"Update": {"TableName": table, "Key": {"PK": pk, "SK": e["sk"]},
                            "UpdateExpression": "SET family_id = :k",
                            "ExpressionAttributeValues": {":k": keep.family_id}}} for e in entries]
        try:
            client.transact_write_items(TransactItems=ops)
        except client.exceptions.TransactionCanceledException as err:
            raise ConflictError("one of the families was changed by someone else") from err
        return merged

    # ---------- review sessions ----------

    # ---------- events (calendar) ----------

    def create_event(self, household_id: str, event: dict, user_id: str) -> dict:
        event_id = new_id("evt")
        item = {"PK": f"HH#{household_id}", "SK": f"EVENT#{event_id}",
                **{k: v for k, v in event.items() if v is not None},
                "event_id": event_id, "created_by": user_id, "created_at": now_iso()}
        self._put_new(item)
        return _strip_keys(item)

    def list_events(self, household_id: str) -> list[dict]:
        return [_strip_keys(i) for i in self._query_prefix(f"HH#{household_id}", "EVENT#")]

    def get_event(self, household_id: str, event_id: str) -> dict:
        item = self._get(f"HH#{household_id}", f"EVENT#{event_id}")
        if not item:
            raise NotFoundError(f"event {event_id} not found")
        return _strip_keys(item)

    def update_event(self, household_id: str, event_id: str, changes: dict,
                     *, only_if_not_given: bool = False) -> dict:
        """Set fields (a None value removes the field). Fails if the event doesn't exist."""
        sets = {k: v for k, v in changes.items() if v is not None}
        removes = [k for k, v in changes.items() if v is None]
        names = {f"#f{i}": k for i, k in enumerate([*sets, *removes])}
        by_name = {v: k for k, v in names.items()}
        values = {f":v{i}": v for i, v in enumerate(sets.values())}
        expression = []
        if sets:
            expression.append("SET " + ", ".join(f"{by_name[k]} = :v{i}" for i, k in enumerate(sets)))
        if removes:
            expression.append("REMOVE " + ", ".join(by_name[k] for k in removes))
        condition = "attribute_exists(PK)" + (" AND attribute_not_exists(given)" if only_if_not_given else "")
        kwargs = {"ExpressionAttributeNames": names} if names else {}
        if values:
            kwargs["ExpressionAttributeValues"] = values
        try:
            if not expression:
                return self.get_event(household_id, event_id)
            item = self.table.update_item(
                Key={"PK": f"HH#{household_id}", "SK": f"EVENT#{event_id}"},
                UpdateExpression=" ".join(expression), ConditionExpression=condition,
                ReturnValues="ALL_NEW", **kwargs)["Attributes"]
        except self.table.meta.client.exceptions.ConditionalCheckFailedException as err:
            self.get_event(household_id, event_id)  # NotFoundError if it's missing
            raise ConflictError(f"shagun for event {event_id} is already recorded") from err
        return _strip_keys(item)

    def delete_event(self, household_id: str, event_id: str) -> None:
        try:
            self.table.delete_item(Key={"PK": f"HH#{household_id}", "SK": f"EVENT#{event_id}"},
                                   ConditionExpression="attribute_exists(PK)")
        except self.table.meta.client.exceptions.ConditionalCheckFailedException as err:
            raise NotFoundError(f"event {event_id} not found") from err

    def create_session(self, household_id: str, user_id: str, source: str,
                       status: str, session_id: Optional[str] = None) -> dict:
        session_id = session_id or new_id("ses")
        item = {"PK": f"HH#{household_id}", "SK": f"SESSION#{session_id}", "session_id": session_id,
                "household_id": household_id, "source": source, "status": status,
                "created_by": user_id, "created_at": now_iso(), "data": "[]"}
        self._put_new(item)
        return self._session_out(item)

    def get_session(self, household_id: str, session_id: str) -> dict:
        item = self._get(f"HH#{household_id}", f"SESSION#{session_id}")
        if not item:
            raise NotFoundError(f"session {session_id} not found")
        return self._session_out(item)

    def update_session(self, household_id: str, session_id: str, *, status: str,
                       entries: Optional[list] = None, transcript: Optional[str] = None,
                       error: Optional[str] = None, expect_status: Optional[str] = None) -> None:
        """Change a session's status (and optionally its review entries).

        `expect_status` guards against double-processing, e.g. confirming twice.
        """
        sets, values, names = ["#s = :s", "updated_at = :u"], {":s": status, ":u": now_iso()}, {"#s": "status"}
        if entries is not None:
            sets.append("#d = :d")
            values[":d"] = json.dumps(entries, ensure_ascii=False)  # JSON string: scores are floats
            names["#d"] = "data"
        if transcript is not None:
            sets.append("transcript = :t")
            values[":t"] = transcript
        if error is not None:
            sets.append("#e = :e")
            values[":e"] = error
            names["#e"] = "error"
        condition = "attribute_exists(PK)"
        if expect_status:
            condition += " AND #s = :expect"
            values[":expect"] = expect_status
        try:
            self.table.update_item(
                Key={"PK": f"HH#{household_id}", "SK": f"SESSION#{session_id}"},
                UpdateExpression="SET " + ", ".join(sets), ConditionExpression=condition,
                ExpressionAttributeValues=values, ExpressionAttributeNames=names,
            )
        except self.table.meta.client.exceptions.ConditionalCheckFailedException as err:
            raise ConflictError(f"session {session_id} is not '{expect_status or 'present'}'") from err

    @staticmethod
    def _session_out(item: dict) -> dict:
        out = _strip_keys(item)
        out["entries"] = json.loads(out.pop("data", "[]") or "[]")
        return out
