"""POST /entries/text {"text"}: typed or already-transcribed envelopes -> review session.

Synchronous: returns the session ready for review. Used by the typed-entry
fallback and by Ishita's live counting mode (browser speech -> text -> here).
"""

from handlers import pipeline
from handlers.http import ApiError, api, store

MAX_CHARS = 5000


@api
def handler(request):
    text = request.require("text")
    if len(text) > MAX_CHARS:
        raise ApiError(400, f"text is longer than {MAX_CHARS} characters")
    household_id = request.household_id()
    session = store().create_session(household_id, request.user_id, source="text", status="processing")
    return 201, pipeline.process(store(), household_id, session["session_id"], text)
