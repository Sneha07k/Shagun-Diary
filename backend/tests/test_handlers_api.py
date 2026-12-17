"""End-to-end through the HTTP handlers, with fake AWS and fake extraction."""

from handlers import entries_text, families, health, households, sessions
from conftest_aws import aws_env, call, store  # noqa: F401 - pytest fixtures


def _household(user="user-a"):
    status, body = call(households.create, user, {"name": "Joshi parivar"})
    assert status == 201
    return body


def _text(text, user="user-a"):
    status, body = call(entries_text.handler, user, {"text": text})
    assert status == 201, body
    return body


def test_health_needs_no_login(store):
    assert call(health.handler, sub=False) == (200, {"status": "ok", "service": "shagun-diary"})


def test_must_sign_in_and_join_household(store):
    assert call(households.me, sub=False)[0] == 401
    status, body = call(households.me, "new-user")
    assert status == 200 and body["household"] is None
    assert call(entries_text.handler, "new-user", {"text": "Rakesh Sharma 2100"})[0] == 403


def test_full_counting_night(store):
    hh = _household()
    # A second family member joins with the invite code and shares the ledger
    status, joined = call(households.join, "user-b", {"invite_code": hh["invite_code"]})
    assert status == 200 and len(joined["members"]) == 2

    session = _text("Rakesh Sharma 2100. Sunil Verma 1100")
    assert session["status"] == "ready"
    assert [e["decision"] for e in session["entries"]] == ["new_family", "new_family"]

    status, saved = call(sessions.confirm, "user-a", {"decisions": [
        {"index": 0, "action": "new"},
        {"index": 1, "action": "new", "display_name": "Verma ji (Dwarka)"},
    ]}, {"id": session["session_id"]})
    assert status == 200 and len(saved["saved"]) == 2

    # Confirming twice must not save twice
    assert call(sessions.confirm, "user-a", {"decisions": []}, {"id": session["session_id"]})[0] == 409

    # Next envelope from the same person: the other household member records it
    again = _text("Rakesh Sharma 5100", user="user-b")
    entry = again["entries"][0]
    rakesh_id = saved["saved"][0]["family_id"]
    assert entry["candidates"][0]["family_id"] == rakesh_id
    decision = [] if entry["decision"] == "auto_link" else [{"index": 0, "action": "link", "family_id": rakesh_id}]
    assert call(sessions.confirm, "user-b", {"decisions": decision}, {"id": again["session_id"]})[0] == 200

    status, ledger = call(families.list_all, "user-a")
    totals = {f["display_name"]: f["total_received"] for f in ledger["families"]}
    assert totals == {"Rakesh Sharma": 7200, "Verma ji (Dwarka)": 1100}

    status, detail = call(families.get, "user-a", path={"id": rakesh_id})
    assert status == 200 and [e["amount"] for e in detail["entries"]] == [5100, 2100]
    assert {e["created_by"] for e in detail["entries"]} == {"user-a", "user-b"}  # who added what


def test_confirm_requires_a_decision_for_unsure_entries(store):
    _household()
    session = _text("Rakesh Sharma 2100")
    status, body = call(sessions.confirm, "user-a", {"decisions": []}, {"id": session["session_id"]})
    assert status == 400 and "[0]" in body["error"]
    status, _ = call(sessions.confirm, "user-a", {"decisions": [{"index": 0, "action": "link", "family_id": "fam_nope"}]},
                     {"id": session["session_id"]})
    assert status == 404
    # Nothing was half-saved, so the session can still be confirmed properly
    assert call(sessions.get, "user-a", path={"id": session["session_id"]})[1]["status"] == "ready"


def test_user_corrections_are_saved(store):
    _household()
    session = _text("Rakesh Sharma 2100")
    call(sessions.confirm, "user-a", {"decisions": [
        {"index": 0, "action": "new", "amount": 2500, "items": ["mithai"], "direction": "given"}]},
        {"id": session["session_id"]})
    family = call(families.list_all, "user-a")[1]["families"][0]
    assert (family["total_given"], family["total_received"]) == (2500, 0)


def test_corrected_name_is_used_and_candidates_show_locality(store):
    _household()
    first = _text("Rakesh Sharma 2100")
    call(sessions.confirm, "user-a", {"decisions": [
        {"index": 0, "action": "new", "locality": "Rohini", "given_name": "Rakesh"}]}, {"id": first["session_id"]})
    family = call(families.list_all, "user-a")[1]["families"][0]
    assert family["locality"] == "Rohini"

    again = _text("Rakesh Sharma 1100")
    assert again["entries"][0]["candidates"][0]["locality"] == "Rohini"

    status, body = call(sessions.confirm, "user-a", {"decisions": [
        {"index": 0, "action": "new", "amount": "lots"}]}, {"id": again["session_id"]})
    assert status == 400 and "amount" in body["error"]
    assert call(sessions.get, "user-a", path={"id": again["session_id"]})[1]["status"] == "ready"


def test_other_households_cannot_read_your_session(store):
    _household("user-a")
    session = _text("Rakesh Sharma 2100")
    _household("user-c")
    assert call(sessions.get, "user-c", path={"id": session["session_id"]})[0] == 404


def test_merge_duplicates(store):
    _household()
    first = _text("Rakesh Sharma 2100")
    a = call(sessions.confirm, "user-a", {"decisions": [{"index": 0, "action": "new"}]},
             {"id": first["session_id"]})[1]["saved"][0]["family_id"]
    second = _text("Pinky Gupta 1100")
    b = call(sessions.confirm, "user-a", {"decisions": [{"index": 0, "action": "new"}]},
             {"id": second["session_id"]})[1]["saved"][0]["family_id"]
    assert call(families.merge, "user-a", {"keep_id": a, "merge_id": a})[0] == 400
    status, body = call(families.merge, "user-a", {"keep_id": a, "merge_id": b})
    assert status == 200
    ledger = call(families.list_all, "user-a")[1]["families"]
    assert len(ledger) == 1 and ledger[0]["total_received"] == 3200


def test_bad_input_is_a_400_not_a_crash(store):
    _household()
    event = {"body": "not json", "requestContext": {"authorizer": {"jwt": {"claims": {"sub": "user-a"}}}}}
    assert entries_text.handler(event, None)["statusCode"] == 400
    assert call(entries_text.handler, "user-a", {"text": "   "})[0] == 400
