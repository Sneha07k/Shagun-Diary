"""The one place handlers call Sneha's AI core (extraction + resolver).

Keeping the calls here means the API code doesn't care how extraction works,
and local runs can swap Bedrock for a fake with FAKE_EXTRACTION=1.
"""

import os
import re

from extraction import extract_entries
from models import Family, MatchResult, Mention
from resolver import learn_alias, resolve

__all__ = ["extract", "learn_alias", "resolve"]


class _FakeClient:
    """Offline stand-in for Bedrock: one entry per sentence, amount = first number."""

    def call(self, system: str, transcript: str, tool: dict) -> dict:
        entries = []
        for sentence in filter(None, (s.strip() for s in re.split(r"[.\n]+", transcript))):
            words = sentence.split()
            number = next((int(w) for w in words if w.isdigit()), None)
            name = [w for w in words if not w.isdigit()]
            entries.append({"raw_text": sentence, "direction": "received",
                            "given_name": name[0] if len(name) > 1 else None,
                            "surname": name[1] if len(name) > 1 else (name[0] if name else None),
                            "amount": number, "amount_spoken": str(number) if number else None})
        return {"entries": entries}


def extract(transcript: str) -> list[Mention]:
    if os.environ.get("FAKE_EXTRACTION") == "1":
        return extract_entries(transcript, client=_FakeClient())
    from extraction.bedrock_client import BedrockClient
    return extract_entries(transcript, client=BedrockClient(region=os.environ.get("BEDROCK_REGION") or None))


def match(mention: Mention, families: list[Family]) -> MatchResult:
    return resolve(mention, families)
