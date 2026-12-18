"""Calendar: a household's upcoming functions (weddings, griha pravesh...) with shagun reminders.

GET    /events               -> {events, reminders}  (reminders: events due soon, shagun not yet given)
POST   /events               {title, date, kind?, time?, family_id?, location?, notes?, remind_days?}
                             -> 201 event
GET    /events/{id}          -> event
PUT    /events/{id}          any of the fields above; null clears an optional field -> event
DELETE /events/{id}          -> {deleted}
POST   /events/{id}/given    {amount, items?} -> {event, entry}: records the shagun we gave
                             as a "given" entry in that family's ledger
GET    /events/{id}/ics      -> text/calendar file with alarms, for the phone's own calendar

Every event comes back with days_until, status, the linked family, and a suggested amount
(what that family last gave us, rounded to a customary amount by Ishita's suggest_amount).
All routes share one Lambda, so a laptop running sam local starts one container, not seven.
Dates are Indian dates (IST, UTC+5:30). Owner: Samidha.
"""

import re
from datetime import date, datetime, timedelta, timezone
from typing import Any, Optional

from agent.suggest import suggest_amount
from handlers.http import ApiError, RawResponse, api, store

IST = timezone(timedelta(hours=5, minutes=30))
KINDS = ("wedding", "engagement", "birthday", "anniversary", "griha_pravesh", "mundan",
         "naming", "festival", "other")
DEFAULT_REMIND_DAYS = [7, 1]
REMIND_AT = (9, 0)  # alarms in the phone calendar go off at 9:00 IST
MAX_AMOUNT = 10_000_000
TIME_RE = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")


def today() -> date:
    return datetime.now(IST).date()


# ---------------------------------------------------------------- validation

def _text(body: dict, key: str, limit: int, required: bool = False) -> Optional[str]:
    value = body.get(key)
    if value is None or (isinstance(value, str) and not value.strip()):
        if required:
            raise ApiError(400, f"'{key}' is required")
        return None
    if not isinstance(value, str):
        raise ApiError(400, f"'{key}' must be text")
    value = value.strip()
    if len(value) > limit:
        raise ApiError(400, f"'{key}' is longer than {limit} characters")
    return value


def _fields(body: dict, household_id: str, partial: bool) -> dict:
    """Validated event fields from a request body. With partial=True only keys present are returned."""
    out: dict[str, Any] = {}

    def present(key: str) -> bool:
        return not partial or key in body

    if present("title"):
        out["title"] = _text(body, "title", 100, required=True)
    if present("date"):
        raw = _text(body, "date", 10, required=True)
        try:
            out["date"] = date.fromisoformat(raw).isoformat()
        except ValueError as err:
            raise ApiError(400, "'date' must look like 2027-02-05") from err
    if present("time"):
        value = _text(body, "time", 5)
        if value is not None and not TIME_RE.match(value):
            raise ApiError(400, "'time' must look like 18:30")
        out["time"] = value
    if present("kind"):
        value = _text(body, "kind", 20) or "other"
        if value not in KINDS:
            raise ApiError(400, f"'kind' must be one of {', '.join(KINDS)}")
        out["kind"] = value
    if present("family_id"):
        value = _text(body, "family_id", 40)
        if value is not None:
            store().get_family_item(household_id, value)  # 404 if it isn't in this household
        out["family_id"] = value
    if present("location"):
        out["location"] = _text(body, "location", 100)
    if present("notes"):
        out["notes"] = _text(body, "notes", 500)
    if present("remind_days"):
        value = body.get("remind_days")
        if value is None:
            value = DEFAULT_REMIND_DAYS
        if (not isinstance(value, list) or len(value) > 3
                or any(isinstance(d, bool) or not isinstance(d, int) or not 0 <= d <= 60 for d in value)):
            raise ApiError(400, "'remind_days' must be up to 3 whole numbers of days, 0 to 60")
        out["remind_days"] = sorted(set(value), reverse=True)
    return out


# ---------------------------------------------------------------- output

def _context(household_id: str) -> tuple[dict, dict]:
    """Families by id, and each family's received amounts oldest first, read once per request."""
    families = {f.family_id: f for f in store().list_families(household_id)}
    received: dict[str, list[int]] = {}
    for e in sorted(store().list_entries(household_id), key=lambda e: e.get("created_at") or ""):
        if e.get("direction") == "received" and e.get("amount"):
            received.setdefault(e.get("family_id"), []).append(e["amount"])
    return families, received


def _out(event: dict, families: dict, received: dict) -> dict:
    days = (date.fromisoformat(event["date"]) - today()).days
    family = families.get(event.get("family_id"))
    given = event.get("given")
    remind_days = event.get("remind_days") or DEFAULT_REMIND_DAYS
    suggestion = None
    if family and not given:
        amounts = received.get(family.family_id, [])
        amount = suggest_amount(amounts)
        if amount:
            suggestion = {"amount": amount, "last_received": amounts[-1],
                          "reason": "what they gave us last time, rounded to a shagun amount"}
    status = "given" if given else "today" if days == 0 else "upcoming" if days > 0 else "past"
    return {
        **event,
        "kind": event.get("kind") or "other",
        "remind_days": remind_days,
        "days_until": days,
        "status": status,
        "remind": not given and 0 <= days <= max(remind_days),
        "family": ({"family_id": family.family_id, "display_name": family.display_name,
                    "locality": family.locality} if family else None),
        "suggestion": suggestion,
    }


def _one(household_id: str, event: dict) -> dict:
    return _out(event, *_context(household_id))


# ---------------------------------------------------------------- routes

@api
def list_all(request):
    household_id = request.household_id()
    families, received = _context(household_id)
    events = sorted((_out(e, families, received) for e in store().list_events(household_id)),
                    key=lambda e: (e["date"], e.get("time") or ""))
    return {"events": events, "reminders": [e for e in events if e["remind"]]}


@api
def create(request):
    household_id = request.household_id()
    fields = _fields(request.body, household_id, partial=False)
    if "remind_days" not in request.body:
        fields["remind_days"] = DEFAULT_REMIND_DAYS
    return 201, _one(household_id, store().create_event(household_id, fields, request.user_id))


@api
def get(request):
    household_id = request.household_id()
    return _one(household_id, store().get_event(household_id, request.path_params["id"]))


@api
def update(request):
    household_id = request.household_id()
    fields = _fields(request.body, household_id, partial=True)
    for key in ("title", "date"):  # required fields can be changed, not removed
        if key in fields and fields[key] is None:
            raise ApiError(400, f"'{key}' can't be empty")
    event = store().update_event(household_id, request.path_params["id"], fields)
    return _one(household_id, event)


@api
def delete(request):
    household_id = request.household_id()
    store().delete_event(household_id, request.path_params["id"])
    return {"deleted": request.path_params["id"]}


@api
def mark_given(request):
    """Record the shagun we gave at this event: a "given" entry in the family's ledger."""
    household_id, event_id = request.household_id(), request.path_params["id"]
    amount = request.body.get("amount")
    if isinstance(amount, bool) or not isinstance(amount, int) or not 0 < amount <= MAX_AMOUNT:
        raise ApiError(400, "'amount' must be a whole number of rupees")
    items = request.body.get("items") or []
    if not isinstance(items, list) or not all(isinstance(i, str) and i.strip() for i in items):
        raise ApiError(400, "'items' must be a list of words")
    event = store().get_event(household_id, event_id)
    family_id = event.get("family_id")
    if not family_id:
        raise ApiError(400, "link this event to a family first")
    family = store().get_family_item(household_id, family_id)

    # Claim first, so two people tapping at once can't record it twice.
    given = {"amount": amount, "by": request.user_id, "at": datetime.now(IST).isoformat(timespec="seconds")}
    store().update_event(household_id, event_id, {"given": given}, only_if_not_given=True)
    try:
        entry = store().add_entry(household_id, {
            "family_id": family_id, "family_name": family["display_name"], "direction": "given",
            "amount": amount, "items": [i.strip() for i in items],
            "raw_text": f"{event['title']} ({event['date']})", "event_id": event_id,
        }, request.user_id)
    except Exception:
        store().update_event(household_id, event_id, {"given": None})  # undo the claim
        raise
    event = store().update_event(household_id, event_id, {"given": {**given, "entry_id": entry["entry_id"]}})
    return 201, {"event": _one(household_id, event), "entry": entry}


@api
def ics(request):
    household_id = request.household_id()
    event = _one(household_id, store().get_event(household_id, request.path_params["id"]))
    return RawResponse(to_ics(event), "text/calendar; charset=utf-8", f"shagun-{event['event_id']}.ics")


ROUTES = {
    ("GET", "list"): list_all, ("POST", "list"): create,
    ("GET", "one"): get, ("PUT", "one"): update, ("DELETE", "one"): delete,
    ("POST", "given"): mark_given, ("GET", "ics"): ics,
}


def handler(event: dict, context: Any = None) -> dict:
    """One Lambda for every /events route: pick the function from the method and path."""
    method = (((event.get("requestContext") or {}).get("http") or {}).get("method")
              or event.get("httpMethod") or "").upper()
    path = (event.get("rawPath") or event.get("path") or "").rstrip("/")
    if not (event.get("pathParameters") or {}).get("id"):
        kind = "list"
    elif path.endswith("/given"):
        kind = "given"
    elif path.endswith("/ics"):
        kind = "ics"
    else:
        kind = "one"
    route = ROUTES.get((method, kind))
    if route is None:
        return {"statusCode": 405, "headers": {"Content-Type": "application/json"},
                "body": '{"error": "method not allowed"}'}
    return route(event, context)


# ---------------------------------------------------------------- calendar file

def _ics_text(value: str) -> str:
    return (value.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,")
            .replace("\r\n", "\\n").replace("\n", "\\n"))


def _fold(line: str) -> str:
    """Lines over 75 bytes continue on the next line after a space (RFC 5545); Hindi is 3 bytes a letter."""
    out, current = [], ""
    for ch in line:
        if len((current + ch).encode()) > (75 if not out else 74):
            out.append(current)
            current = ch
        else:
            current += ch
    out.append(current)
    return "\r\n ".join(out)


def _utc(day: date, hour: int, minute: int) -> str:
    moment = datetime(day.year, day.month, day.day, hour, minute, tzinfo=IST).astimezone(timezone.utc)
    return moment.strftime("%Y%m%dT%H%M%SZ")


def to_ics(event: dict) -> str:
    day = date.fromisoformat(event["date"])
    family = event.get("family")
    description = []
    if family:
        description.append(f"Family: {family['display_name']}" + (f", {family['locality']}" if family.get("locality") else ""))
    if event.get("suggestion"):
        description.append(f"Suggested shagun: Rs {event['suggestion']['amount']:,}")
    if event.get("notes"):
        description.append(event["notes"])
    description.append("From Shagun Diary")

    lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Shagun Diary//Calendar//EN", "CALSCALE:GREGORIAN",
             "BEGIN:VEVENT", f"UID:{event['event_id']}@shagun-diary",
             f"DTSTAMP:{datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')}"]
    if event.get("time"):
        hour, minute = map(int, event["time"].split(":"))
        start = datetime(day.year, day.month, day.day, hour, minute, tzinfo=IST)
        lines += [f"DTSTART:{_utc(day, hour, minute)}",
                  f"DTEND:{(start + timedelta(hours=3)).astimezone(timezone.utc).strftime('%Y%m%dT%H%M%SZ')}"]
    else:
        lines += [f"DTSTART;VALUE=DATE:{day.strftime('%Y%m%d')}",
                  f"DTEND;VALUE=DATE:{(day + timedelta(days=1)).strftime('%Y%m%d')}"]
    lines.append(f"SUMMARY:{_ics_text(event['title'])}")
    if event.get("location"):
        lines.append(f"LOCATION:{_ics_text(event['location'])}")
    lines.append(f"DESCRIPTION:{_ics_text(chr(10).join(description))}")
    for days in event.get("remind_days") or DEFAULT_REMIND_DAYS:
        reminder = "today" if days == 0 else "tomorrow" if days == 1 else f"in {days} days"
        lines += ["BEGIN:VALARM", "ACTION:DISPLAY",
                  f"DESCRIPTION:{_ics_text(event['title'] + ' ' + reminder + '. Shagun ready?')}",
                  f"TRIGGER;VALUE=DATE-TIME:{_utc(day - timedelta(days=days), *REMIND_AT)}",
                  "END:VALARM"]
    lines += ["END:VEVENT", "END:VCALENDAR"]
    return "\r\n".join(_fold(line) for line in lines) + "\r\n"
