# Shagun Diary API (owner: Samidha)

**Sample requests/responses:** [`backend/api-samples/`](../../api-samples/), one JSON file per call, generated
from the real handlers by `scripts/make_api_samples.py`. Use them as frontend mocks.

Base URL: the `ApiUrl` output of `sam deploy` (e.g. `https://abc123.execute-api.ap-southeast-2.amazonaws.com/dev`).
Not deployed yet; until then use the samples. CORS allows any origin during development (incl. `http://localhost:5173`).

**Auth:** every route except `/health` needs `Authorization: Bearer <Cognito ID token>`.
Sign-in uses the Cognito user pool from the `UserPoolId` / `UserPoolClientId` outputs (email + password).
Errors always look like `{"error": "message"}` with status 400 / 401 / 403 / 404 / 409 / 500.

## Typical flow

```
sign in -> GET /me
  household null? -> POST /households {name}   or   POST /households/join {invite_code}
record   -> POST /entries/text {text}          (typed, or speech already turned into text)
         -> POST /uploads {content_type} -> PUT audio to upload.url -> poll GET /sessions/{id}
review   -> POST /sessions/{id}/confirm {decisions}
ledger   -> GET /families -> GET /families/{id}
```

## Routes

| Method | Path | Body | Returns |
|---|---|---|---|
| GET | `/health` | – | `{"status":"ok"}` |
| GET | `/me` | – | `{user_id, email, household: null \| Household}` |
| POST | `/households` | `{"name"}` | `201 Household` (includes `invite_code`) |
| POST | `/households/join` | `{"invite_code"}` | `Household` with `members` |
| POST | `/entries/text` | `{"text"}` (≤5000 chars) | `201 Session` (already `ready` or `failed`) |
| POST | `/uploads` | `{"content_type": "audio/webm"}` | `201 {session, upload: {url, method:"PUT", headers, expires_in}}` — only if voice is enabled |
| GET | `/sessions/{id}` | – | `Session` |
| POST | `/sessions/{id}/confirm` | `{"decisions": [...]}` | `{session_id, saved: [Entry], skipped}` |
| GET | `/families` | – | `{"families": [Family + totals]}` newest activity first |
| GET | `/families/{id}` | – | `Family + totals + entries: [Entry]` |
| POST | `/families/merge` | `{"keep_id", "merge_id"}` | `{family, merged_from}` |
| GET | `/events` | – | `{events: [Event], reminders: [Event]}` sorted by date; `reminders` = due soon, shagun not given |
| POST | `/events` | `{title, date, kind?, time?, family_id?, location?, notes?, remind_days?}` | `201 Event` |
| GET | `/events/{id}` | – | `Event` |
| PUT | `/events/{id}` | any Event field; `null` clears an optional one | `Event` |
| DELETE | `/events/{id}` | – | `{deleted}` |
| POST | `/events/{id}/given` | `{amount, items?}` | `201 {event, entry}`: adds a `given` entry to the family's ledger; `409` if already recorded |
| GET | `/events/{id}/ics` | – | `text/calendar` file with alarms, to add to the phone's calendar |

## Shapes

```jsonc
// Session
{
  "session_id": "ses_1a2b3c4d5e6f",
  "status": "uploading | transcribing | processing | ready | confirming | confirmed | failed",
  "source": "text | voice",
  "transcript": "Rakesh Sharma ji Rohini wale ikkis sau...",
  "error": "only when failed",
  "created_by": "<cognito sub>", "created_at": "2026-12-18T10:00:00.000+00:00",
  "entries": [
    {
      "index": 0,
      "mention": {"raw_text": "...", "direction": "received", "given_name": "Rakesh", "surname": "Sharma",
                  "locality": "Rohini", "relation": null, "linked_person": null,
                  "amount": 2100, "items": ["mithai"], "needs_review": false},
      "decision": "auto_link | ask_user | new_family",
      "candidates": [{"family_id": "fam_...", "display_name": "Rakesh Sharma", "locality": "Rohini",
                      "relation": "padosi", "score": 0.7, "reasons": ["same surname", "same locality (rohini)"],
                      "conflicts": 0}],          // best first, at most 3
      "suggested_family_id": "fam_... (only for auto_link)"
    }
  ]
}

// Confirm body: one decision per entry. auto_link entries may be left out (they use suggested_family_id).
{"decisions": [
  {"index": 0, "action": "link", "family_id": "fam_..."},
  {"index": 1, "action": "new", "display_name": "Sharma ji (Rohini)"},   // display_name optional
  {"index": 2, "action": "skip"},
  {"index": 3, "action": "link", "family_id": "fam_...", "amount": 2500, "items": [], "direction": "given"}  // user corrections
]}
// Correctable fields: amount, items, direction, given_name, surname, locality, relation, linked_person.
// Corrected names are remembered, so the same description links automatically next time.

// Family (in /families)
{"family_id": "fam_...", "display_name": "Rakesh Sharma", "surname": "Sharma", "given_names": ["Rakesh"],
 "aliases": ["g=RAKES s=SARMA l=rohini"], "locality": "Rohini", "relation": null, "linked_to": null,
 "total_received": 7200, "total_given": 0, "balance": 7200, "entry_count": 2, "last_entry_at": "..."}

// Entry
{"entry_id": "ent_...", "family_id": "fam_...", "family_name": "Rakesh Sharma", "direction": "received",
 "amount": 2100, "items": ["mithai"], "raw_text": "...", "session_id": "ses_...",
 "created_by": "<cognito sub>", "created_at": "..."}
```

**Voice:** after `PUT` to `upload.url` (with the returned `Content-Type` header), poll
`GET /sessions/{id}` every 2–3 s until `status` is `ready` or `failed` (usually 15–60 s).
Voice is off by default (`EnableTranscribe=false`): Transcribe needs the AWS Paid plan.

### Event (calendar)
`{event_id, title, date: "2027-02-05", time?: "19:00", kind, family_id?, location?, notes?,
remind_days: [7, 1], days_until, status: upcoming | today | past | given, remind: bool,
family: {family_id, display_name, locality} | null,
suggestion: {amount, last_received, reason} | null, given?: {amount, at, by, entry_id}}`

- `kind`: wedding, engagement, birthday, anniversary, griha_pravesh, mundan, naming, festival, other.
- `days_until` and `status` use today's date in India (IST).
- `suggestion` is what that family last gave us, rounded up to a customary amount (Ishita's `suggest_amount`).
- Samples: `api-samples/events-*.json`.

## Run locally (no AWS account)

```
cd backend
.venv\Scripts\activate
pytest                      # all tests, fake AWS via moto
```

`AUTH_MODE=dev` lets handlers accept an `X-User-Id` header instead of a Cognito token,
and `FAKE_EXTRACTION=1` replaces Bedrock with a simple offline parser. Never set these in AWS.

## Deploy (Samidha)

```
cd backend
sam build
sam deploy --guided --profile shagun     # first time; asks for BedrockModelId, saves samconfig.toml
```
