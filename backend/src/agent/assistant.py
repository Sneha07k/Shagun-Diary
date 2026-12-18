"""The "Kitna dena hai?" answer with a model: the model reads the question, code answers it.

Questions whose words match the ledger are answered as offline, without the model. For the
rest (Devanagari, spellings the ledger doesn't have), the model (extraction.strands_client.
model_from_env: local Ollama for Plan B, or Bedrock) only turns the question into who it is
about, through Strands structured output, so the JSON shape is enforced while it generates.
Looking the family up, the amount and the sentence come from the same code as the offline
answerer (offline.answer_for), so every amount shown is from the ledger.

Why not a tool-calling agent: with llama3.2:3b it answered 0 of 23 answerable eval
questions right and wrote made-up amounts into 19 of 32 answers (see eval/README.md).
"""

import asyncio
from typing import Any, Optional

import httpx
from pydantic import BaseModel, Field, ValidationError

from agent.ledger import Ledger
from agent.offline import answer_for, describe
from agent.service import ModelUnavailable
from extraction.strands_client import model_from_env
from extraction.tidy import tidy_identity

NOT_A_VALUE = {"", "null", "none", "n/a"}  # llama3.2:3b sometimes writes "null" as text

READ_PROMPT = """You read a question from an Indian family about how much shagun to give someone.
Fill in only what the question says about that person or family; leave everything else null. Never guess.
Write names and places in Latin letters, e.g. शर्मा -> Sharma, रोहिणी -> Rohini.
Leave out honorifics like ji, sahab, uncle, aunty."""


class _Question(BaseModel):
    given_name: Optional[str] = Field(None, description='First name, e.g. "Rakesh"')
    surname: Optional[str] = Field(None, description='Family name, e.g. "Sharma"')
    locality: Optional[str] = Field(None, description='Where they live, e.g. "Rohini"')
    relation: Optional[str] = Field(None, description='How they are related, e.g. "bua", "mama", "padosi"')
    linked_person: Optional[str] = Field(
        None, description='Someone they are known through, e.g. "Pinky" in "Pinky ke sasural wale"')


async def _read(question: str, model: Any) -> Optional[_Question]:
    messages = [{"role": "user", "content": [{"text": question}]}]
    result = None
    async for event in model.structured_output(_Question, messages, system_prompt=READ_PROMPT):
        if "output" in event:
            result = event["output"]
    return result


def read_question(question: str, model: Any) -> dict:
    """Who the question is about, as the model read it; {} if its output was unusable."""
    try:
        read = asyncio.run(_read(question, model))
    except (ValidationError, ValueError):
        read = None
    if read is None:
        return {}
    fields = {k: v.strip() for k, v in read.model_dump().items() if v and v.strip().lower() not in NOT_A_VALUE}
    # Sneha's cleanup for the same model's habits: "aunty" as a relation, "mama" as a surname, "Pinky ke ..."
    return tidy_identity({**fields, "raw_text": question})


def explain_ollama_error(err: Exception, model: Any) -> Optional[str]:
    """A message saying what to fix, for the two mistakes everyone makes; None for anything else."""
    if type(model).__name__ != "OllamaModel":
        return None
    # Under sam local, OLLAMA_HOST must be http://host.docker.internal:11434: localhost there is the Lambda's container.
    if isinstance(err, (httpx.ConnectError, ConnectionError)):  # ollama's client raises the builtin one
        return f"Ollama is not reachable at {model.host}. Is the Ollama app running?"
    if getattr(err, "status_code", None) == 404:  # ollama.ResponseError
        name = model.get_config()["model_id"]
        return f"Ollama has no model {name!r}. Run: ollama pull {name}"
    return None


def answer_with_model(question: str, ledger: Ledger, model: Optional[Any] = None) -> dict:
    # Words that exactly match the ledger come first: when they find the family, or two families to
    # ask between, the model isn't asked. On the eval its extra fields made clear matches look unsure.
    matched = describe(ledger, question)
    first = answer_for(matched, ledger, mode="offline")
    if first["family"] or len(first["candidates"]) > 1:
        return first

    model = model or model_from_env()
    try:
        read = read_question(question, model)
    except Exception as err:
        reason = explain_ollama_error(err, model)
        if reason:
            raise ModelUnavailable(reason) from err
        raise
    # The model fills in what the ledger words can't see (Devanagari, spellings). Unusable model
    # output just leaves the ledger match, never a guess.
    described = {k: matched[k] or read.get(k) for k in matched}
    return answer_for(described, ledger, mode="model")
