"""Score how likely a spoken mention refers to an existing family.

Each signal either supports a match, contradicts it, or is neutral because
one side doesn't mention it. Missing information is never a contradiction:
"Sharma ji" with no locality can still be Rakesh Sharma from Rohini.
"""

from typing import Optional

from jellyfish import jaro_winkler_similarity

from models import Candidate, Family, Mention
from resolver.normalise import clean, normalise_locality, phonetic_key, strip_honorifics

# Support
SURNAME_MATCH = 0.50
SURNAME_SIMILAR = 0.30
ALIAS_MATCH = 0.60
GIVEN_MATCH = 0.30
LOCALITY_MATCH = 0.20
RELATION_MATCH = 0.20
LINKED_MATCH = 0.25

# Contradiction
SURNAME_CONFLICT = -0.60
GIVEN_CONFLICT = -0.40
LOCALITY_CONFLICT = -0.40
LINKED_CONFLICT = -0.40
RELATION_CONFLICT = -0.15  # relations are free text, so a mismatch is weak evidence

SIMILAR = 0.90       # Jaro-Winkler threshold for "same name, different spelling"
MAX_CANDIDATES = 3


def _similar(a: str, b: str) -> bool:
    return a == b or jaro_winkler_similarity(a, b) >= SIMILAR


def _present(value: Optional[str]) -> bool:
    return bool(value and value.strip())


def alias_key(mention: Mention) -> str:
    """A stable key for how a family was described, e.g. 's=SARMA l=rohini'.

    Saved on a family when the user confirms a match, so the same description
    links automatically next time.
    """
    parts = []
    if _present(mention.given_name):
        parts.append(f"g={phonetic_key(mention.given_name)}")
    if _present(mention.surname):
        parts.append(f"s={phonetic_key(mention.surname)}")
    if _present(mention.locality):
        parts.append(f"l={normalise_locality(mention.locality)}")
    if _present(mention.relation):
        parts.append(f"r={strip_honorifics(mention.relation)}")
    if _present(mention.linked_person):
        parts.append(f"p={phonetic_key(mention.linked_person)}")
    return " ".join(parts)


def score_family(mention: Mention, family: Family) -> Candidate:
    score = 0.0
    conflicts = 0
    reasons: list[str] = []

    if _present(mention.surname) and _present(family.surname):
        said, known = phonetic_key(mention.surname), phonetic_key(family.surname)
        if said == known:
            score += SURNAME_MATCH
            reasons.append("same surname")
        elif _similar(said, known):
            score += SURNAME_SIMILAR
            reasons.append(f"similar surname ({family.surname})")
        else:
            score += SURNAME_CONFLICT
            conflicts += 1
            reasons.append(f"different surname ({family.surname})")

    key = alias_key(mention)
    if key and key in family.aliases:
        score += ALIAS_MATCH
        reasons.append("described this way before")

    if _present(mention.given_name) and family.given_names:
        said = phonetic_key(mention.given_name)
        if any(_similar(said, phonetic_key(g)) for g in family.given_names):
            score += GIVEN_MATCH
            reasons.append("first name matches")
        else:
            score += GIVEN_CONFLICT
            conflicts += 1
            reasons.append(f"different first name ({', '.join(family.given_names)})")

    if _present(mention.locality) and _present(family.locality):
        said, known = normalise_locality(mention.locality), normalise_locality(family.locality)
        if _similar(said, known):
            score += LOCALITY_MATCH
            reasons.append(f"same locality ({known})")
        else:
            score += LOCALITY_CONFLICT
            conflicts += 1
            reasons.append(f"different locality ({known})")

    if _present(mention.relation) and _present(family.relation):
        if strip_honorifics(mention.relation) == strip_honorifics(family.relation):
            score += RELATION_MATCH
            reasons.append(f"same relation ({clean(family.relation)})")
        else:
            score += RELATION_CONFLICT
            conflicts += 1
            reasons.append(f"different relation ({clean(family.relation)})")

    if _present(mention.linked_person) and _present(family.linked_to):
        if _similar(phonetic_key(mention.linked_person), phonetic_key(family.linked_to)):
            score += LINKED_MATCH
            reasons.append(f"linked to {family.linked_to}")
        else:
            score += LINKED_CONFLICT
            conflicts += 1
            reasons.append(f"linked to someone else ({family.linked_to})")

    return Candidate(family_id=family.family_id, score=round(min(max(score, 0.0), 1.0), 2), reasons=reasons, conflicts=conflicts)


def rank(mention: Mention, families: list[Family]) -> list[Candidate]:
    """Best-scoring families first. Families with no supporting evidence are dropped."""
    scored = [score_family(mention, f) for f in families]
    return sorted((c for c in scored if c.score > 0), key=lambda c: c.score, reverse=True)[:MAX_CANDIDATES]
