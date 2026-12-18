"""The one entry point handlers call. FAKE_AGENT=1 answers without a model (and without Strands)."""

import os

from agent.ledger import Ledger
from agent.offline import answer_offline


class ModelUnavailable(Exception):
    """The model can't be used (e.g. Ollama not running); the message says what to fix."""


def answer(question: str, ledger: Ledger) -> dict:
    if os.environ.get("FAKE_AGENT") == "1":
        return answer_offline(question, ledger)
    from agent.assistant import answer_with_agent  # imports Strands only when needed
    return answer_with_agent(question, ledger)
