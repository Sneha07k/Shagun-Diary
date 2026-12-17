"""Core data types shared across the backend."""

from dataclasses import dataclass, field
from typing import Literal, Optional

Direction = Literal["received", "given"]
Decision = Literal["auto_link", "ask_user", "new_family"]


@dataclass
class Mention:
    """One spoken envelope, as extracted from a transcript. Says nothing about identity."""

    raw_text: str
    direction: Direction = "received"
    given_name: Optional[str] = None
    surname: Optional[str] = None
    locality: Optional[str] = None
    relation: Optional[str] = None
    linked_person: Optional[str] = None
    amount: Optional[int] = None
    items: list[str] = field(default_factory=list)
    needs_review: bool = False  # extraction wasn't sure; the user should check this entry


@dataclass
class Family:
    """A household the user exchanges gifts with."""

    family_id: str
    display_name: str
    surname: Optional[str] = None
    given_names: list[str] = field(default_factory=list)
    aliases: list[str] = field(default_factory=list)
    locality: Optional[str] = None
    relation: Optional[str] = None
    linked_to: Optional[str] = None


@dataclass
class Candidate:
    family_id: str
    score: float
    reasons: list[str] = field(default_factory=list)
    conflicts: int = 0  # how many signals contradicted this family


@dataclass
class MatchResult:
    decision: Decision
    candidates: list[Candidate] = field(default_factory=list)
