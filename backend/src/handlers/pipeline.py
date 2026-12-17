"""Transcript -> review entries. Shared by the voice pipeline and POST /entries/text."""

import logging
from dataclasses import asdict

from handlers import core
from models import Family, Mention
from storage import Store

log = logging.getLogger(__name__)


def review_entries(mentions: list[Mention], families: list[Family]) -> list[dict]:
    """What the review screen shows: each mention with its match decision and candidates."""
    by_id = {f.family_id: f for f in families}
    entries = []
    for index, mention in enumerate(mentions):
        result = core.match(mention, families)
        # Enough about each candidate for "Rakesh Sharma (Rohini) or Sunil Sharma (Dwarka)?"
        candidates = [{**asdict(c),
                       "display_name": by_id[c.family_id].display_name if c.family_id in by_id else c.family_id,
                       "locality": by_id[c.family_id].locality if c.family_id in by_id else None,
                       "relation": by_id[c.family_id].relation if c.family_id in by_id else None}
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
