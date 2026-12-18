"""Answer "kitna dena hai?" without a model (FAKE_AGENT=1).

Picks names, localities and relations out of the question by looking them up in
the ledger, then runs the tools. answer_for() is shared with the model path
(assistant.py), which only replaces how the question is read.
"""

from typing import Optional

from agent import tools
from agent.ledger import Ledger
from resolver.normalise import clean, normalise_locality, phonetic_key, strip_honorifics

MIN_NAME_LEN = 3  # skip short words ("ko", "do") so they never match a name


def rupees(amount: int) -> str:
    """Indian digit grouping: 2100 -> ₹2,100, 150000 -> ₹1,50,000."""
    digits = str(amount)
    if len(digits) <= 3:
        return f"₹{digits}"
    head, tail = digits[:-3], digits[-3:]
    groups = []
    while len(head) > 2:
        head, groups = head[:-2], [head[-2:], *groups]
    return "₹" + ",".join([head, *groups, tail])


def describe(ledger: Ledger, question: str) -> dict:
    """The parts of the question that match something in the ledger."""
    text = clean(question)
    keys = {phonetic_key(w) for w in text.split() if len(w) >= MIN_NAME_LEN}
    found: dict[str, Optional[str]] = {"given_name": None, "surname": None, "locality": None, "relation": None,
                                       "linked_person": None}
    for family in ledger.list_families():
        if family.surname and phonetic_key(family.surname) in keys:
            found["surname"] = found["surname"] or family.surname
        for name in family.given_names:
            if phonetic_key(name) in keys:
                found["given_name"] = found["given_name"] or name
        if family.locality and f" {normalise_locality(family.locality)} " in f" {text} ":
            found["locality"] = found["locality"] or family.locality
        if family.relation and f" {strip_honorifics(clean(family.relation))} " in f" {text} ":
            found["relation"] = found["relation"] or family.relation
        if family.linked_to and phonetic_key(family.linked_to) in keys:  # "Pinky ke sasural wale"
            found["linked_person"] = found["linked_person"] or family.linked_to
    return found


def answer_offline(question: str, ledger: Ledger) -> dict:
    return answer_for(describe(ledger, question), ledger, mode="offline")


def answer_for(described: dict, ledger: Ledger, mode: str) -> dict:
    """Look the described family up and answer. Every amount in the answer comes from the ledger."""
    out = {"answer": "", "suggested_amount": None, "family": None, "candidates": [], "sources": [], "mode": mode}
    if not any(described.values()):
        out["answer"] = ("Ledger mein is naam ki koi family nahi mili, so there is no history to suggest from. "
                         "Naam ya jagah ke saath poochho, jaise 'Sharma ji Rohini wale'.")
        return out

    search = tools.search_families(ledger, **described)
    out["candidates"] = search["candidates"]
    if search["best_family_id"] is None:
        if search["decision"] == "new_family" or not search["candidates"]:
            said = " ".join(v for v in described.values() if v)
            out["answer"] = f"'{said}' ledger mein nahi mila, so there is no history to suggest from."
        else:
            options = " ya ".join(f"{c['display_name']} ({c['locality'] or c['relation'] or '?'})"
                                  for c in search["candidates"][:2])
            out["answer"] = f"Kaun se? {options}?"
        return out

    history = tools.get_history(ledger, search["best_family_id"])
    out["family"] = {k: history[k] for k in ("family_id", "display_name", "locality")}
    out["sources"] = history["entries"]
    amount = tools.suggest_for(history)
    if amount is None:
        out["answer"] = f"{history['display_name']} se abhi tak koi shagun record nahi hai, so no suggestion yet."
        return out

    latest = [e for e in history["entries"] if e["direction"] == "received"][-1]
    out["suggested_amount"] = amount
    rounded = ", rounded up to a shagun amount" if amount != latest["amount"] else ""
    out["answer"] = (f"{rupees(amount)} dena theek rahega. {history['display_name']} ne last time "
                     f"{rupees(latest['amount'])} diya tha ({(latest['created_at'] or '')[:10]}){rounded}.")
    return out
