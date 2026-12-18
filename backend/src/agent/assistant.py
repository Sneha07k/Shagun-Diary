"""The "Kitna dena hai?" agent: Strands Agents + a model, with the tools in tools.py.

Model: Amazon Bedrock, or a local Ollama model when MODEL_PROVIDER=ollama (Plan B).
The tools record what they looked up, so the response can show sources and the
suggested amount alongside the model's words, and the model can't invent either.
"""

import os
from typing import Any, Optional

import httpx
from strands import Agent, tool
from strands.models import BedrockModel

from agent import tools
from agent.ledger import Ledger
from agent.service import ModelUnavailable

SYSTEM_PROMPT = """You help an Indian family decide how much shagun to give at a wedding.
1. Call search_families with whatever the user said about the family (name, surname, locality, relation).
2. If best_family_id is null and there are candidates, ask which family they mean, naming the top two
   with their locality. Stop. If there are no candidates, say there is no history for them. Stop.
3. Otherwise call get_history with best_family_id, then suggest_amount_for_family.
   Never invent a number or a past gift. If there is no suggestion, say they have not given us shagun yet.
Answer in two short sentences of Hinglish: the amount, then why (which family, what they gave last time and when)."""


def build_agent(ledger: Ledger, found: dict, model: Optional[Any] = None) -> Agent:
    """`found` collects what the tools looked up, for the response's sources."""

    @tool
    def search_families(given_name: Optional[str] = None, surname: Optional[str] = None,
                        locality: Optional[str] = None, relation: Optional[str] = None,
                        linked_person: Optional[str] = None) -> dict:
        """Find families in the ledger matching a description.

        Args:
            given_name: First name, e.g. "Rakesh".
            surname: Family name, e.g. "Sharma".
            locality: Where they live, e.g. "Rohini".
            relation: How they are related, e.g. "bua", "mama", "padosi".
            linked_person: Someone the family is known through, e.g. "Pinky" in "Pinky ke sasural wale".
        """
        result = tools.search_families(ledger, given_name, surname, locality, relation, linked_person)
        found["candidates"] = result["candidates"]
        return result

    @tool
    def get_history(family_id: str) -> dict:
        """Every shagun exchanged with one family, oldest first.

        Args:
            family_id: The family_id from search_families.
        """
        history = tools.get_history(ledger, family_id)
        if history is None:
            return {"error": f"no family {family_id}"}
        found["family"] = {k: history[k] for k in ("family_id", "display_name", "locality")}
        found["sources"] = history["entries"]
        found["history"] = history
        return history

    @tool
    def suggest_amount_for_family(family_id: str) -> dict:
        """Suggested amount to give: their latest gift to us, rounded up to a shagun amount.

        Args:
            family_id: The family_id from search_families.
        """
        history = found.get("history") if found.get("family", {}).get("family_id") == family_id \
            else tools.get_history(ledger, family_id)
        amount = tools.suggest_for(history) if history else None
        found["suggested_amount"] = amount
        return {"suggested_amount": amount} if amount else {"suggested_amount": None, "reason": "no gifts received"}

    return Agent(model=model or default_model(), tools=[search_families, get_history, suggest_amount_for_family],
                 system_prompt=SYSTEM_PROMPT, callback_handler=None)


def uses_ollama() -> bool:
    return os.environ.get("MODEL_PROVIDER") == "ollama"


def default_model() -> Any:
    if not uses_ollama():
        return BedrockModel(
            model_id=os.environ["BEDROCK_MODEL_ID"],
            region_name=os.environ.get("BEDROCK_REGION") or os.environ.get("AWS_REGION"),
            temperature=0,
        )
    from strands.models.ollama import OllamaModel  # needs strands-agents[ollama]

    if not os.environ.get("OLLAMA_MODEL"):
        raise ModelUnavailable("OLLAMA_MODEL is not set (the model name, as in `ollama list`)")
    # Empty OLLAMA_HOST = Ollama's default, http://localhost:11434. Under sam local, start-local
    # sets http://host.docker.internal:11434, since localhost there is the Lambda's container.
    return OllamaModel(os.environ.get("OLLAMA_HOST") or None,
                       model_id=os.environ["OLLAMA_MODEL"], temperature=0)


def explain_ollama_error(err: Exception) -> Optional[str]:
    """A message saying what to fix, for the two mistakes everyone makes; None for anything else."""
    host = os.environ.get("OLLAMA_HOST") or "http://localhost:11434"
    if isinstance(err, httpx.ConnectError):
        return f"Ollama is not reachable at {host}. Is the Ollama app running?"
    if getattr(err, "status_code", None) == 404:  # ollama.ResponseError
        name = os.environ.get("OLLAMA_MODEL")
        return f"Ollama has no model {name!r}. Run: ollama pull {name}"
    return None


def answer_with_agent(question: str, ledger: Ledger, model: Optional[Any] = None) -> dict:
    found: dict = {}
    try:
        result = build_agent(ledger, found, model)(question)
    except Exception as err:
        reason = explain_ollama_error(err) if uses_ollama() and model is None else None
        if reason:
            raise ModelUnavailable(reason) from err
        raise
    return {
        "answer": str(result).strip(),
        "suggested_amount": found.get("suggested_amount"),
        "family": found.get("family"),
        "candidates": found.get("candidates", []),
        "sources": found.get("sources", []),
        "mode": "agent",
    }
