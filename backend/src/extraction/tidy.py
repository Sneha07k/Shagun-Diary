"""Fix the identity fields small models get wrong, using rules rather than trust.

Measured on llama3.2:3b: honorifics stored as names ("ji" as relation, "uncle" as
surname), relation words stored as names ("mama" as surname), and
"Pinky ke sasural wale" read as surname "Pinky" with locality "ke sasural wale".
"""

import re
from typing import Optional

from resolver.normalise import clean, normalise_locality, strip_honorifics

RELATIONS = {
    "mama", "mami", "mausi", "mausa", "bua", "fufa", "phupha", "chacha", "chachi", "tau", "tai",
    "nana", "nani", "dada", "dadi", "bhabhi", "jija", "jiju", "saas", "sasur", "sasural",
    "padosi", "bhanja", "bhanji", "bhatija", "bhatiji", "devar", "nanad", "sala", "sali",
}

# "Pinky ke sasural wale", "Neha didi ki saas", "Raju ka parivar"
_LINKED = re.compile(r"\b([a-z]+)(?: [a-z]+)? (?:ke|ki|ka) ([a-z]+(?: wale| wali)?)\b")

_NAME_FIELDS = ("given_name", "surname")


def _value(text: Optional[str]) -> Optional[str]:
    """None if the text is empty or nothing but honorifics ("ji", "uncle")."""
    if not text or not strip_honorifics(text):
        return None
    return text.strip()


def _is_relation(text: Optional[str]) -> bool:
    return bool(text) and any(word in RELATIONS for word in clean(text).split())


def tidy_identity(entry: dict) -> dict:
    fields = {f: _value(entry.get(f)) for f in ("given_name", "surname", "locality", "relation", "linked_person")}
    raw = clean(entry.get("raw_text") or "")

    # Relation words in a name slot belong in `relation`
    for f in _NAME_FIELDS:
        if _is_relation(fields[f]):
            fields["relation"] = fields["relation"] or fields[f]
            fields[f] = None

    # "<person> ke/ki/ka <relation>": the person is who they're known through, not their name
    linked = _LINKED.search(raw)
    if linked and _is_relation(linked.group(2)):
        person = linked.group(1)
        fields["linked_person"] = fields["linked_person"] or person.capitalize()
        fields["relation"] = fields["relation"] or linked.group(2)
        for f in _NAME_FIELDS:
            if fields[f] and clean(fields[f]) == person:
                fields[f] = None
    elif fields["linked_person"]:
        # Nothing in the words links them through someone: it's their own name
        if not fields["given_name"] and not fields["surname"]:
            fields["given_name"] = fields["linked_person"]
        elif clean(fields["linked_person"]) not in {clean(fields[f] or "") for f in _NAME_FIELDS}:
            fields["given_name"] = fields["given_name"] or fields["linked_person"]
        fields["linked_person"] = None

    # A locality that is really a relation phrase ("ke sasural wale")
    if fields["locality"]:
        place = normalise_locality(fields["locality"])
        if not place or _is_relation(place):
            fields["locality"] = None

    return fields
