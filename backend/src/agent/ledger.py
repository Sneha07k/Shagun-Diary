"""What the agent reads: a household's families and their shagun entries.

The agent never talks to DynamoDB directly. handlers/ask.py adapts Samidha's
Store to this interface; tests and offline runs use MemoryLedger.
"""

from typing import Protocol

from models import Family


class Ledger(Protocol):
    def list_families(self) -> list[Family]: ...

    def list_entries(self, family_id: str) -> list[dict]:
        """Entries shaped like the API's Entry: direction, amount, items, created_at, ..."""
        ...


class MemoryLedger:
    def __init__(self, families: list[Family], entries: list[dict]):
        self.families = families
        self.entries = entries

    def list_families(self) -> list[Family]:
        return list(self.families)

    def list_entries(self, family_id: str) -> list[dict]:
        return [e for e in self.entries if e.get("family_id") == family_id]
