"""Pure amount logic for the agent. No Strands or AWS imports, so tests run anywhere."""

from typing import Optional

# Customary shagun amounts: the extra 1 (or 01) makes them "shubh".
SHAGUN_STEPS = [101, 251, 501, 1100, 2100, 3100, 5100, 11000, 21000, 51000]


def round_to_shagun(amount: int) -> int:
    """Smallest customary amount that is at least `amount`. Above the ladder, keep it as is."""
    for step in SHAGUN_STEPS:
        if step >= amount:
            return step
    return amount


def suggest_amount(received: list[int]) -> Optional[int]:
    """What to give back, given what this family gave us (oldest first).

    Reciprocity: match the most recent gift, rounded up to a customary amount.
    Returns None when there is no history, so the agent says so instead of guessing.
    """
    amounts = [a for a in received if a and a > 0]
    if not amounts:
        return None
    return round_to_shagun(amounts[-1])
