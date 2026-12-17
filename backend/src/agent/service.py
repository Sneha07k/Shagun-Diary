"""The one entry point handlers call. FAKE_AGENT=1 answers without Bedrock (and without Strands)."""

import os

from agent.ledger import Ledger
from agent.offline import answer_offline


def answer(question: str, ledger: Ledger) -> dict:
    if os.environ.get("FAKE_AGENT") == "1":
        return answer_offline(question, ledger)
    from agent.assistant import answer_with_agent  # imports Strands only when needed
    return answer_with_agent(question, ledger)
