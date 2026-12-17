"""Review sessions.

GET  /sessions/{id}          -> status + entries to review (poll until 'ready')
POST /sessions/{id}/confirm  -> save the reviewed entries to the ledger

Confirm body:
    {"decisions": [
        {"index": 0, "action": "link", "family_id": "fam_..."},
        {"index": 1, "action": "new", "display_name": "Sharma ji (Rohini)"},
        {"index": 2, "action": "skip"}
    ]}
Each decision may also carry the user's corrections from the review screen:
"amount", "items", "direction", "given_name", "surname", "locality",
"relation", "linked_person". Entries the system auto-linked may be left
out; they are saved to the suggested family.
"""

import uuid
from dataclasses import replace

from handlers import core
from handlers.http import ApiError, api, store
from models import Family, Mention
from storage import ConflictError

ACTIONS = {"link", "new", "skip"}


@api
def get(request):
    return store().get_session(request.household_id(), request.path_params["id"])


def _plan(session: dict, decisions: list) -> list[tuple[dict, dict]]:
    """Pair each review entry with a validated decision, or raise 400."""
    by_index = {}
    for d in decisions:
        if not isinstance(d, dict) or not isinstance(d.get("index"), int) or d.get("action") not in ACTIONS:
            raise ApiError(400, "each decision needs an integer 'index' and an 'action' of link/new/skip")
        if d["action"] == "link" and not isinstance(d.get("family_id"), str):
            raise ApiError(400, f"decision {d['index']}: 'link' needs a family_id")
        _corrections(d)  # reject bad edits before anything is written
        by_index[d["index"]] = d

    plan, missing = [], []
    for entry in session["entries"]:
        decision = by_index.pop(entry["index"], None)
        if decision is None and entry.get("suggested_family_id"):
            decision = {"index": entry["index"], "action": "link", "family_id": entry["suggested_family_id"]}
        if decision is None:
            missing.append(entry["index"])
        else:
            plan.append((entry, decision))
    if missing:
        raise ApiError(400, f"entries {missing} still need a decision")
    if by_index:
        raise ApiError(400, f"no such entries: {sorted(by_index)}")
    return plan


TEXT_FIELDS = ("given_name", "surname", "locality", "relation", "linked_person")


def _corrections(decision: dict) -> dict:
    """Fields the user fixed on the review screen. Corrected names are what get learned as aliases."""
    out = {}
    if "amount" in decision:
        amount = decision["amount"]
        if amount is not None and (isinstance(amount, bool) or not isinstance(amount, int) or amount < 0):
            raise ApiError(400, f"decision {decision['index']}: amount must be a whole number of rupees")
        out["amount"] = amount
    if "items" in decision:
        if not isinstance(decision["items"], list) or not all(isinstance(i, str) for i in decision["items"]):
            raise ApiError(400, f"decision {decision['index']}: items must be a list of strings")
        out["items"] = [i.strip() for i in decision["items"] if i.strip()]
    if "direction" in decision:
        if decision["direction"] not in ("received", "given"):
            raise ApiError(400, f"decision {decision['index']}: direction must be received or given")
        out["direction"] = decision["direction"]
    for key in TEXT_FIELDS:
        if key in decision:
            value = decision[key]
            if value is not None and not isinstance(value, str):
                raise ApiError(400, f"decision {decision['index']}: {key} must be text")
            out[key] = (value or "").strip()[:80] or None
    return out


def _new_family(mention: Mention, display_name: str | None) -> Family:
    name_parts = [p for p in (mention.given_name, mention.surname) if p]
    fallback = " ".join(name_parts) or mention.relation or mention.raw_text[:40]
    family = Family(
        family_id=f"fam_{uuid.uuid4().hex[:12]}",
        display_name=(display_name or "").strip()[:80] or fallback,
        surname=mention.surname,
        given_names=[mention.given_name] if mention.given_name else [],
        locality=mention.locality,
        relation=mention.relation,
        linked_to=mention.linked_person,
    )
    return core.learn_alias(family, mention)


def _link(household_id: str, family_id: str, mention: Mention) -> Family:
    """Teach the family this new way of being described, retrying if someone else saved first."""
    for _ in range(3):
        family, version = store().get_family(household_id, family_id)
        updated = core.learn_alias(family, mention)
        if updated == family:
            return family
        try:
            store().update_family(household_id, updated, version)
            return updated
        except ConflictError:
            continue
    raise ConflictError(f"family {family_id} keeps changing; try again")


@api
def confirm(request):
    household_id, session_id = request.household_id(), request.path_params["id"]
    session = store().get_session(household_id, session_id)
    if session["status"] != "ready":
        raise ApiError(409, f"session is '{session['status']}', not ready to confirm")
    decisions = request.body.get("decisions", [])
    if not isinstance(decisions, list):
        raise ApiError(400, "'decisions' must be a list")
    plan = _plan(session, decisions)

    # Check every linked family exists before writing anything.
    for _, decision in plan:
        if decision["action"] == "link":
            store().get_family(household_id, decision["family_id"])

    # Claim the session so a double-tap on "Confirm" can't save everything twice.
    store().update_session(household_id, session_id, status="confirming", expect_status="ready")
    saved, skipped = [], 0
    try:
        for entry, decision in plan:
            if decision["action"] == "skip":
                skipped += 1
                continue
            mention = replace(Mention(**entry["mention"]), **_corrections(decision))
            if decision["action"] == "new":
                family = store().create_family(household_id, _new_family(mention, decision.get("display_name")),
                                               request.user_id)
            else:
                family = _link(household_id, decision["family_id"], mention)
            saved.append(store().add_entry(household_id, {
                "family_id": family.family_id, "family_name": family.display_name,
                "direction": mention.direction, "amount": mention.amount, "items": mention.items,
                "raw_text": mention.raw_text, "session_id": session_id,
            }, request.user_id))
    except Exception:
        # Reopen the session so the user can retry. Entries saved before the error
        # stay saved; a retry may duplicate them, which is visible and fixable via merge,
        # unlike a silently lost envelope.
        store().update_session(household_id, session_id, status="ready")
        raise
    store().update_session(household_id, session_id, status="confirmed")
    return {"session_id": session_id, "saved": saved, "skipped": skipped}
