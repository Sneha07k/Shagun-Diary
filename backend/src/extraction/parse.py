"""Validate the model's output and turn it into Mentions.

The model's output is never trusted blindly: structure is checked, amounts are
cross-checked against our own parser, and identity fields are tidied by rules.
"""

from typing import Any, Optional

from extraction.amounts import parse_amount
from extraction.tidy import tidy_identity
from models import Mention


class ExtractionError(ValueError):
    """The model's output was unusable (wrong shape), so the call should be retried."""


def _text(value: Any) -> Optional[str]:
    if isinstance(value, str) and value.strip():
        return value.strip()
    return None


def _amount(entry: dict) -> tuple[Optional[int], bool]:
    """Returns (amount, needs_review)."""
    said = parse_amount(entry.get("amount_spoken"))
    claimed = entry.get("amount")
    if isinstance(claimed, bool) or (claimed is not None and not isinstance(claimed, int)):
        claimed = None

    if claimed is not None and claimed <= 0:
        return None, True
    if said is not None and claimed is not None and said != claimed:
        # Small models slip on number words ("gyarah hazaar" → 180000); the parser only
        # answers when it fully understands the words, so prefer it, and still flag it.
        return said, True
    if claimed is None and said is not None:
        return said, False
    if claimed is not None and said is None and _text(entry.get("amount_spoken")):
        return claimed, False  # parser didn't understand the words; trust the model
    return claimed, False


def mentions_from_output(data: Any) -> list[Mention]:
    if not isinstance(data, dict) or not isinstance(data.get("entries"), list):
        raise ExtractionError("expected an object with an 'entries' list")

    mentions = []
    for entry in data["entries"]:
        if not isinstance(entry, dict):
            raise ExtractionError("each entry must be an object")
        raw_text = _text(entry.get("raw_text"))
        if raw_text is None:
            raise ExtractionError("entry is missing raw_text")

        amount, review = _amount(entry)
        direction = entry.get("direction") if entry.get("direction") in ("received", "given") else "received"
        items = [i.strip() for i in entry.get("items") or [] if isinstance(i, str) and i.strip()]
        identity = tidy_identity({**{f: _text(entry.get(f)) for f in entry}, "raw_text": raw_text})
        has_identity = any(identity[f] for f in ("given_name", "surname", "relation", "linked_person"))

        mentions.append(Mention(
            raw_text=raw_text,
            direction=direction,
            **identity,
            amount=amount,
            items=items,
            # Nothing to identify the giver, or nothing given at all: a human should look
            needs_review=review or not has_identity or (amount is None and not items),
        ))
    return mentions
