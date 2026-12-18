"""Generate backend/api-samples/*.json by calling the real handlers on fake AWS.

The samples are real responses, so they always match the API. Re-run after any API change:

    cd backend
    .venv\\Scripts\\python scripts\\make_api_samples.py

Only extraction is scripted (no Bedrock); matching uses Sneha's real resolver.
"""

import json
import os
import sys
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / "src"), str(HERE.parent / "tests")]
OUT = HERE.parent / "api-samples"

for key, value in {"AWS_ACCESS_KEY_ID": "x", "AWS_SECRET_ACCESS_KEY": "x", "AWS_DEFAULT_REGION": "ap-southeast-2",
                   "AWS_REGION": "ap-southeast-2", "AUDIO_BUCKET": "shagun-diary-audio-dev"}.items():
    os.environ[key] = value

import boto3  # noqa: E402
from moto import mock_aws  # noqa: E402

from handlers import core, entries_text, events, families, health, households, http, sessions, transcription, uploads  # noqa: E402
from models import Family, Mention  # noqa: E402
from storage import Store  # noqa: E402

TRANSCRIPT = ("Sharma ji Rohini wale, ikkis sau aur mithai ka dabba. Sharma uncle, gyarah sau. "
              "Sunita bua, ikyavan sau. Pinky ke sasural wale, do hazaar ek sau. "
              "Rakesh Sharma ji Rohini se, paanch hazaar ek sau.")
SCRIPTED = [
    Mention(raw_text="Sharma ji Rohini wale, ikkis sau aur mithai ka dabba", surname="Sharma", locality="Rohini",
            amount=2100, items=["mithai ka dabba"]),
    Mention(raw_text="Sharma uncle, gyarah sau", surname="Sharma", relation="uncle", amount=1100),
    Mention(raw_text="Sunita bua, ikyavan sau", given_name="Sunita", relation="bua", amount=5100),
    Mention(raw_text="Pinky ke sasural wale, do hazaar ek sau", relation="sasural wale", linked_person="Pinky",
            amount=2100),
    Mention(raw_text="Rakesh Sharma ji Rohini se, paanch hazaar ek sau", given_name="Rakesh", surname="Sharma",
            locality="Rohini", amount=5100),
]
core.extract = lambda transcript: list(SCRIPTED)

USER = "4f1c2a9e-sneha-sub"
SAMPLE_TODAY = date(2026, 12, 18)  # event dates below are relative to this; the app's mock mode shifts them
events.today = lambda: SAMPLE_TODAY


def event(body=None, path=None, user=USER):
    claims = {"sub": user, "email": "sneha@example.com"} if user else None
    return {"body": json.dumps(body) if body is not None else None, "pathParameters": path or {},
            "requestContext": {"authorizer": {"jwt": {"claims": claims}}} if claims else {}}


def save(name, method, path, handler, body=None, path_params=None, user=USER, note=None):
    response = handler(event(body, path_params, user), None)
    sample = {"request": {"method": method, "path": path,
                          "headers": {"Authorization": "Bearer <Cognito ID token>"} if user else {}}}
    if body is not None:
        sample["request"]["body"] = body
    sample["response"] = {"status": response["statusCode"], "body": json.loads(response["body"])}
    if note:
        sample = {"note": note, **sample}
    (OUT / f"{name}.json").write_text(json.dumps(sample, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return sample["response"]["body"]


def main():
    OUT.mkdir(exist_ok=True)
    for old in OUT.glob("*.json"):
        old.unlink()
    with mock_aws():
        table = boto3.resource("dynamodb").create_table(
            TableName="shagun", BillingMode="PAY_PER_REQUEST",
            AttributeDefinitions=[{"AttributeName": "PK", "AttributeType": "S"},
                                  {"AttributeName": "SK", "AttributeType": "S"}],
            KeySchema=[{"AttributeName": "PK", "KeyType": "HASH"}, {"AttributeName": "SK", "KeyType": "RANGE"}])
        boto3.client("s3").create_bucket(Bucket=os.environ["AUDIO_BUCKET"],
                                         CreateBucketConfiguration={"LocationConstraint": "ap-southeast-2"})
        store = Store(table)
        http.set_store(store)

        save("health", "GET", "/health", health.handler, user=None)
        save("me-no-household", "GET", "/me", households.me,
             note="First sign-in: household is null, so show 'create or join a household'.")
        hh = save("households-create", "POST", "/households", households.create, {"name": "Joshi parivar"})
        save("households-join", "POST", "/households/join", households.join, {"invite_code": hh["invite_code"]},
             user="7b2d-ishita-sub", note="A second family member joins with the 6-letter code.")
        save("me", "GET", "/me", households.me)

        # A ledger from earlier weddings
        hh_id = hh["household_id"]
        for fam in (Family(family_id="fam_rakesh0001", display_name="Rakesh Sharma", surname="Sharma",
                           given_names=["Rakesh"], locality="Rohini", relation="papa ke office wale"),
                    Family(family_id="fam_sunil00002", display_name="Sunil Sharma", surname="Sharma",
                           given_names=["Sunil"], locality="Dwarka", relation="padosi"),
                    Family(family_id="fam_sunita0003", display_name="Sunita Bua", given_names=["Sunita"],
                           locality="Meerut", relation="bua")):
            store.create_family(hh_id, fam, USER)
        store.add_entry(hh_id, {"family_id": "fam_rakesh0001", "family_name": "Rakesh Sharma", "direction": "given",
                                "amount": 1100, "items": [], "raw_text": "Rakesh ji ke bete ki shaadi, 1100 diye",
                                "session_id": "ses_earlier00001"}, USER)

        session = save("entries-text", "POST", "/entries/text", entries_text.handler, {"text": TRANSCRIPT},
                       note="Returns the session already processed (status 'ready' or 'failed'). "
                            "Each entry: mention + decision + candidates. auto_link entries have suggested_family_id.")
        sid = session["session_id"]
        save("sessions-get-ready", "GET", f"/sessions/{sid}", sessions.get, path_params={"id": sid})

        assert [e["decision"] for e in session["entries"]][-1] == "auto_link", "sample needs an auto_link entry"
        decisions = [
            # ask_user: the user picked Rakesh and fixed the item name
            {"index": 0, "action": "link", "family_id": "fam_rakesh0001", "items": ["mithai"]},
            # new_family: the user named the new family
            {"index": 1, "action": "new", "display_name": "Sharma uncle (mummy ke cousin)"},
            {"index": 2, "action": "link", "family_id": "fam_sunita0003"},
            # new family, with a surname the user typed in
            {"index": 3, "action": "new", "display_name": "Gupta family (Pinky's in-laws)", "surname": "Gupta"},
            # index 4 was auto_link: left out, so it is saved to suggested_family_id
        ]
        save("sessions-confirm", "POST", f"/sessions/{sid}/confirm", sessions.confirm, {"decisions": decisions},
             {"id": sid}, note="One decision per entry: link / new / skip, plus any fields the user corrected "
                               "(amount, items, direction, given_name, surname, locality, relation, linked_person).")

        save("families-list", "GET", "/families", families.list_all)
        save("families-get", "GET", "/families/fam_rakesh0001", families.get, path_params={"id": "fam_rakesh0001"},
             note="entries are newest first. balance = total_received - total_given.")
        save("families-merge", "POST", "/families/merge", families.merge,
             {"keep_id": "fam_rakesh0001", "merge_id": "fam_sunil00002"},
             note="Fixes a duplicate: entries move to keep_id, merge_id is deleted.")

        # Calendar
        wedding = save("events-create", "POST", "/events", events.create, {
            "title": "Rakesh ji ki beti ki shaadi", "date": "2026-12-23", "time": "19:00", "kind": "wedding",
            "family_id": "fam_rakesh0001", "location": "Rohini, Delhi"},
            note="kind: wedding, engagement, birthday, anniversary, griha_pravesh, mundan, naming, festival, other. "
                 "time, family_id, location, notes optional; remind_days defaults to [7, 1]. "
                 "suggestion = what the family gave us last, rounded to a shagun amount (null without history).")
        store.create_event(hh_id, {"title": "Sunita bua ka griha pravesh", "date": "2027-01-15",
                                   "kind": "griha_pravesh", "family_id": "fam_sunita0003",
                                   "remind_days": [7, 1]}, USER)
        store.create_event(hh_id, {"title": "Diwali milan", "date": "2027-11-08", "kind": "festival",
                                   "remind_days": [3]}, USER)
        save("events-list", "GET", "/events", events.list_all,
             note="Sorted by date. reminders = events due within their remind_days whose shagun isn't given yet: "
                  "show them as a banner. days_until is from today in India.")
        eid = wedding["event_id"]
        save("events-update", "PUT", f"/events/{eid}", events.update, {"notes": "Lehenga ka shagun alag", "remind_days": [3, 1]},
             {"id": eid}, note="Send only the fields that change; null clears an optional field.")
        save("events-given", "POST", f"/events/{eid}/given", events.mark_given, {"amount": 2100, "items": ["mithai"]},
             {"id": eid}, note="Records our shagun as a 'given' entry in the family's ledger. 409 if already recorded; "
                               "400 if the event has no family.")
        save("events-delete", "DELETE", f"/events/{eid}", events.delete, path_params={"id": eid})

        upload = save("uploads", "POST", "/uploads", uploads.handler, {"content_type": "audio/webm"},
                      note="Then PUT the audio file to upload.url with the given headers, "
                           "and poll GET /sessions/{id} every 2-3 s until status is ready or failed.")
        vid = upload["session"]["session_id"]
        store.update_session(hh_id, vid, status="transcribing")
        save("sessions-get-transcribing", "GET", f"/sessions/{vid}", sessions.get, path_params={"id": vid},
             note="Still working: keep polling. Statuses: uploading, transcribing, processing, ready, "
                  "confirming, confirmed, failed.")
        transcription.finish({"detail": {"TranscriptionJobName": transcription.job_name(hh_id, vid),
                                         "TranscriptionJobStatus": "FAILED",
                                         "FailureReason": "The media file is too short"}})
        save("sessions-get-failed", "GET", f"/sessions/{vid}", sessions.get, path_params={"id": vid},
             note="Show error to the user and offer to record again or type the entries.")

        # Errors: always {"error": "..."}
        save("error-400-bad-input", "POST", "/entries/text", entries_text.handler, {"text": ""})
        save("error-401-not-signed-in", "GET", "/me", households.me, user=None)
        save("error-403-no-household", "POST", "/entries/text", entries_text.handler, {"text": "Sharma ji 1100"},
             user="new-user-sub")
        save("error-404-not-found", "GET", "/sessions/ses_doesnotexist", sessions.get,
             path_params={"id": "ses_doesnotexist"})
        save("error-409-already-confirmed", "POST", f"/sessions/{sid}/confirm", sessions.confirm,
             {"decisions": []}, {"id": sid})
    print(f"wrote {len(list(OUT.glob('*.json')))} samples to {OUT}")


if __name__ == "__main__":
    main()
