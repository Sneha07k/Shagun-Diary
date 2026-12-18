"""POST /ask {"question"}: "Kitna dena hai?" — how much shagun to give a family, with sources.

Returns {answer, suggested_amount, family, candidates, sources, mode}.
FAKE_AGENT=1 answers offline (no model). Owner: Ishita.
"""

from agent.service import ModelUnavailable, answer
from handlers.http import ApiError, api, store
from models import Family

MAX_CHARS = 500


class StoreLedger:
    """Adapts the DynamoDB Store to the agent's Ledger, scoped to one household."""

    def __init__(self, household_id: str):
        self.household_id = household_id

    def list_families(self) -> list[Family]:
        return store().list_families(self.household_id)

    def list_entries(self, family_id: str) -> list[dict]:
        return store().list_entries(self.household_id, family_id)


@api
def handler(request):
    question = request.require("question")
    if len(question) > MAX_CHARS:
        raise ApiError(400, f"question is longer than {MAX_CHARS} characters")
    try:
        return {"question": question, **answer(question, StoreLedger(request.household_id()))}
    except ModelUnavailable as err:
        raise ApiError(503, str(err)) from err
