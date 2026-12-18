"""Calendar (/events) through the real handler and router, on fake AWS."""

import json
from datetime import date, timedelta

import pytest

from conftest_aws import aws_env, call, store  # noqa: F401 - pytest fixtures
from handlers import entries_text, events, families, households, sessions

TODAY = date(2027, 1, 10)


@pytest.fixture(autouse=True)
def fixed_today(monkeypatch):
    monkeypatch.setattr(events, "today", lambda: TODAY)


def day(offset: int) -> str:
    return (TODAY + timedelta(days=offset)).isoformat()


def route(method, path, user="user-a", body=None, event_id=None):
    """Call the shared events Lambda the way API Gateway would (method + path)."""
    event = {"body": json.dumps(body) if body is not None else None,
             "pathParameters": {"id": event_id} if event_id else {},
             "rawPath": path,
             "requestContext": {"http": {"method": method},
                                "authorizer": {"jwt": {"claims": {"sub": user}}}}}
    response = events.handler(event, None)
    ctype = response["headers"]["Content-Type"]
    return response["statusCode"], (json.loads(response["body"]) if "json" in ctype else response["body"])


def household_with_family(user="user-a"):
    """A household where 'Rakesh Sharma' gave us 2000 (so we should give 2100 back)."""
    assert call(households.create, user, {"name": "Joshi parivar"})[0] == 201
    status, session = call(entries_text.handler, user, {"text": "Rakesh Sharma 2000"})
    assert status == 201
    call(sessions.confirm, user, {"decisions": [{"index": 0, "action": "new"}]}, path={"id": session["session_id"]})
    return call(families.list_all, user)[1]["families"][0]["family_id"]


def new_event(user="user-a", **fields):
    body = {"title": "Sharma ji ki beti ki shaadi", "date": day(5), "kind": "wedding", **fields}
    status, out = route("POST", "/events", user, body)
    assert status == 201, out
    return out


def test_create_and_list_with_suggestion_and_reminder(store):
    family_id = household_with_family()
    created = new_event(family_id=family_id, location="Rohini", time="19:00")

    assert created["days_until"] == 5 and created["status"] == "upcoming"
    assert created["remind_days"] == [7, 1] and created["remind"] is True  # within 7 days
    assert created["family"]["display_name"] == "Rakesh Sharma"
    assert created["suggestion"]["amount"] == 2100  # 2000 rounded up to a shagun amount
    assert created["suggestion"]["last_received"] == 2000

    status, body = route("GET", "/events")
    assert status == 200
    assert [e["event_id"] for e in body["events"]] == [created["event_id"]]
    assert [e["event_id"] for e in body["reminders"]] == [created["event_id"]]


def test_events_are_sorted_and_only_near_ones_remind(store):
    household_with_family()
    later = new_event(title="Griha pravesh", date=day(30), kind="griha_pravesh")
    soon = new_event(title="Mundan", date=day(1), kind="mundan")
    past = new_event(title="Last month", date=day(-20))
    body = route("GET", "/events")[1]
    assert [e["event_id"] for e in body["events"]] == [past["event_id"], soon["event_id"], later["event_id"]]
    assert [e["event_id"] for e in body["reminders"]] == [soon["event_id"]]
    assert past["status"] == "past" and past["remind"] is False
    assert later["suggestion"] is None  # no family linked


def test_no_suggestion_without_history(store):
    household_with_family()
    status, family = call(sessions.confirm, "user-a", {"decisions": [{"index": 0, "action": "new"}]},
                          path={"id": call(entries_text.handler, "user-a", {"text": "Mohan Verma"})[1]["session_id"]})
    no_amount_family = family["saved"][0]["family_id"]
    created = new_event(family_id=no_amount_family)
    assert created["family"] is not None and created["suggestion"] is None


@pytest.mark.parametrize("body,message", [
    ({"date": day(1)}, "'title' is required"),
    ({"title": "x"}, "'date' is required"),
    ({"title": "x", "date": "05/02/2027"}, "'date' must look like"),
    ({"title": "x", "date": day(1), "time": "7pm"}, "'time' must look like"),
    ({"title": "x", "date": day(1), "kind": "party"}, "'kind' must be one of"),
    ({"title": "x", "date": day(1), "remind_days": [1, 2, 3, 4]}, "'remind_days'"),
    ({"title": "x", "date": day(1), "remind_days": [-1]}, "'remind_days'"),
    ({"title": "x" * 101, "date": day(1)}, "longer than 100"),
])
def test_validation(store, body, message):
    household_with_family()
    status, out = route("POST", "/events", body=body)
    assert status == 400 and message in out["error"]


def test_family_must_belong_to_household(store):
    household_with_family()
    assert route("POST", "/events", body={"title": "x", "date": day(1), "family_id": "fam_nope"})[0] == 404


def test_update_and_clear_fields(store):
    family_id = household_with_family()
    created = new_event(family_id=family_id, notes="Bring sweets")
    status, updated = route("PUT", f"/events/{created['event_id']}", body={
        "date": day(2), "notes": None, "remind_days": [3]}, event_id=created["event_id"])
    assert status == 200
    assert updated["date"] == day(2) and "notes" not in updated and updated["remind_days"] == [3]
    assert updated["title"] == created["title"]  # untouched
    assert route("PUT", f"/events/{created['event_id']}", body={"title": None},
                 event_id=created["event_id"])[0] == 400
    assert route("PUT", "/events/evt_nope", body={"notes": "x"}, event_id="evt_nope")[0] == 404


def test_delete(store):
    household_with_family()
    created = new_event()
    assert route("DELETE", f"/events/{created['event_id']}", event_id=created["event_id"])[0] == 200
    assert route("GET", f"/events/{created['event_id']}", event_id=created["event_id"])[0] == 404
    assert route("DELETE", f"/events/{created['event_id']}", event_id=created["event_id"])[0] == 404


def test_mark_given_adds_ledger_entry_once(store):
    family_id = household_with_family()
    created = new_event(family_id=family_id)
    path = f"/events/{created['event_id']}/given"

    status, out = route("POST", path, body={"amount": 2100, "items": ["mithai"]}, event_id=created["event_id"])
    assert status == 201, out
    assert out["event"]["status"] == "given" and out["event"]["remind"] is False
    assert out["event"]["given"]["amount"] == 2100 and out["event"]["given"]["entry_id"] == out["entry"]["entry_id"]
    assert out["entry"]["direction"] == "given" and out["entry"]["event_id"] == created["event_id"]

    family = call(families.get, "user-a", path={"id": family_id})[1]
    assert family["total_given"] == 2100 and family["total_received"] == 2000

    status, out = route("POST", path, body={"amount": 2100}, event_id=created["event_id"])
    assert status == 409  # can't record the same shagun twice
    assert call(families.get, "user-a", path={"id": family_id})[1]["total_given"] == 2100


def test_mark_given_needs_family_and_valid_amount(store):
    household_with_family()
    created = new_event()
    path = f"/events/{created['event_id']}/given"
    assert route("POST", path, body={"amount": 2100}, event_id=created["event_id"])[1]["error"] == \
        "link this event to a family first"
    for bad in (0, -5, "2100", 2100.5, True):
        assert route("POST", path, body={"amount": bad}, event_id=created["event_id"])[0] == 400


def test_shared_with_household_and_private_from_others(store):
    family_id = household_with_family("user-a")
    invite = call(households.me, "user-a")[1]["household"]["invite_code"]
    assert call(households.join, "user-b", {"invite_code": invite})[0] == 200
    created = new_event("user-a", family_id=family_id)

    assert [e["event_id"] for e in route("GET", "/events", "user-b")[1]["events"]] == [created["event_id"]]

    call(households.create, "user-c", {"name": "Other family"})
    assert route("GET", "/events", "user-c")[1]["events"] == []
    assert route("GET", f"/events/{created['event_id']}", "user-c", event_id=created["event_id"])[0] == 404
    assert route("GET", "/events", "nobody")[0] == 403


def test_calendar_file(store):
    family_id = household_with_family()
    created = new_event(family_id=family_id, time="19:00", location="Rohini, Delhi",
                        title="शर्मा जी की बेटी की शादी; reception")
    status, text = route("GET", f"/events/{created['event_id']}/ics", event_id=created["event_id"])
    assert status == 200
    assert text.startswith("BEGIN:VCALENDAR\r\n") and text.endswith("END:VCALENDAR\r\n")
    unfolded = text.replace("\r\n ", "")
    assert "SUMMARY:शर्मा जी की बेटी की शादी\\; reception" in unfolded
    assert "LOCATION:Rohini\\, Delhi" in unfolded
    assert "DTSTART:20270115T133000Z" in text  # 19:00 IST
    assert "Suggested shagun: Rs 2\\,100" in unfolded
    # alarms at 9:00 IST, 7 days and 1 day before
    assert "TRIGGER;VALUE=DATE-TIME:20270108T033000Z" in text
    assert "TRIGGER;VALUE=DATE-TIME:20270114T033000Z" in text
    assert all(len(line.encode()) <= 75 for line in text.split("\r\n"))


def test_all_day_calendar_file(store):
    household_with_family()
    created = new_event()
    text = route("GET", f"/events/{created['event_id']}/ics", event_id=created["event_id"])[1]
    assert "DTSTART;VALUE=DATE:20270115" in text and "DTEND;VALUE=DATE:20270116" in text


def test_unknown_method(store):
    household_with_family()
    assert route("PATCH", "/events")[0] == 405
