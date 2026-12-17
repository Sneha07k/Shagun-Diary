"""The agent's tools as plain functions. No Strands or AWS imports, so tests run anywhere.

assistant.py wraps these for the Strands agent; offline.py calls them directly.
"""

from typing import Optional

from agent.ledger import Ledger
from agent.suggest import suggest_amount
from models import Candidate, Decision, Mention
from resolver import resolve
from resolver.decide import MIN_LEAD


def _best_for_question(decision: Decision, candidates: list[Candidate]) -> Optional[Candidate]:
    """The family a question most likely means, or None if we should ask.

    Looser than auto-linking an entry: a wrong guess here is shown to the user
    ("Rakesh Sharma (Rohini) ne ...") and costs nothing, while a wrong link
    corrupts the ledger. So an uncontradicted match that clearly leads is enough.
    """
    if decision == "auto_link":
        return candidates[0]
    if decision == "new_family" or not candidates or candidates[0].conflicts:
        return None
    runner_up = candidates[1].score if len(candidates) > 1 else 0.0
    return candidates[0] if candidates[0].score - runner_up >= MIN_LEAD else None


def search_families(ledger: Ledger, given_name: Optional[str] = None, surname: Optional[str] = None,
                    locality: Optional[str] = None, relation: Optional[str] = None,
                    linked_person: Optional[str] = None) -> dict:
    """Which families could this description mean? Uses the same resolver as the review screen."""
    said = " ".join(filter(None, [given_name, surname, locality, relation, linked_person]))
    mention = Mention(raw_text=said, given_name=given_name, surname=surname, locality=locality,
                      relation=relation, linked_person=linked_person)
    families = {f.family_id: f for f in ledger.list_families()}
    result = resolve(mention, list(families.values()))
    best = _best_for_question(result.decision, result.candidates)
    return {
        "decision": result.decision,
        "best_family_id": best.family_id if best else None,
        "candidates": [{"family_id": c.family_id, "display_name": families[c.family_id].display_name,
                        "locality": families[c.family_id].locality, "relation": families[c.family_id].relation,
                        "score": round(c.score, 2), "reasons": c.reasons}
                       for c in result.candidates],
    }


def get_history(ledger: Ledger, family_id: str) -> Optional[dict]:
    """Every shagun exchanged with one family, oldest first. None if the family doesn't exist."""
    family = next((f for f in ledger.list_families() if f.family_id == family_id), None)
    if family is None:
        return None
    entries = sorted(ledger.list_entries(family_id), key=lambda e: e.get("created_at") or "")
    entries = [{k: e.get(k) for k in ("entry_id", "direction", "amount", "items", "created_at")} for e in entries]
    return {
        "family_id": family.family_id,
        "display_name": family.display_name,
        "locality": family.locality,
        "entries": entries,
        "total_received": sum(e["amount"] or 0 for e in entries if e["direction"] == "received"),
        "total_given": sum(e["amount"] or 0 for e in entries if e["direction"] == "given"),
    }


def suggest_for(history: dict) -> Optional[int]:
    """What to give this family, from what they gave us."""
    return suggest_amount([e["amount"] for e in history["entries"] if e["direction"] == "received"])
