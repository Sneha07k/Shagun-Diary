"""Transcript -> review entries. Shared by the voice pipeline and POST /entries/text."""

import logging
from dataclasses import asdict

from handlers import core
from models import Family, Mention
from storage import Store

log = logging.getLogger(__name__)


def review_entries(mentions: list[Mention], families: list[Family]) -> list[dict]:
    """What the review screen shows: each mention with its match decision and candidates."""
    names = {f.family_id: f.display_name for f in families}
    entries = []
    for index, mention in enumerate(mentions):
        result = core.match(mention, families)
        candidates = [{**asdict(c), "display_name": names.get(c.family_id, c.family_id)}
                      for c in result.candidates]
        entries.append({
            "index": index,
            "mention": asdict(mention),
            "decision": result.decision,
            "candidates": candidates,
            "suggested_family_id": candidates[0]["family_id"] if result.decision == "auto_link" else None,
        })
    return entries


def process(store: Store, household_id: str, session_id: str, transcript: str) -> dict:
    """Run extraction + matching and leave the session 'ready' (or 'failed')."""
    try:
        mentions = core.extract(transcript)
        entries = review_entries(mentions, store.list_families(household_id))
        store.update_session(household_id, session_id, status="ready", entries=entries, transcript=transcript)
    except Exception as err:  # noqa: BLE001 - record it on the session so the app can show it
        log.exception("processing session %s failed", session_id)
        store.update_session(household_id, session_id, status="failed", transcript=transcript,
                             error=f"{type(err).__name__}: {err}"[:500])
    return store.get_session(household_id, session_id)
