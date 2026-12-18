"""Extraction through Strands Agents, with a local Ollama model or Amazon Bedrock.

Uses the model provider's native structured output. With Ollama that means the
JSON schema is enforced while the model generates (constrained decoding), which
small local models need: asked to call a tool, a 3B model often wanders off-format.

    MODEL_PROVIDER=ollama   OLLAMA_MODEL=llama3.2:3b   OLLAMA_HOST=http://localhost:11434
    MODEL_PROVIDER=bedrock  BEDROCK_MODEL_ID=...        AWS_REGION=...
"""

import asyncio
import os
from typing import Literal, Optional

from pydantic import BaseModel, Field, ValidationError

from extraction.parse import ExtractionError

DEFAULT_OLLAMA_MODEL = "llama3.2:3b"
DEFAULT_OLLAMA_HOST = "http://localhost:11434"


class _Entry(BaseModel):
    raw_text: str = Field(description="The exact words for this envelope, copied from the transcript")
    given_name: Optional[str] = None
    surname: Optional[str] = None
    locality: Optional[str] = None
    relation: Optional[str] = None
    linked_person: Optional[str] = None
    amount: Optional[int] = Field(None, description="Rupees as an integer")
    amount_spoken: Optional[str] = Field(None, description="The amount exactly as said")
    items: list[str] = Field(default_factory=list)
    direction: Literal["received", "given"] = "received"


class _Entries(BaseModel):
    entries: list[_Entry]


def _provider() -> str:
    # The SAM template declares these variables as "" in AWS, so empty means "not set".
    explicit = (os.environ.get("MODEL_PROVIDER") or "").strip().lower()
    if explicit:
        return explicit
    bedrock_id = os.environ.get("BEDROCK_MODEL_ID") or ""
    return "bedrock" if bedrock_id and bedrock_id != "local" else "ollama"


def model_from_env():
    """The Strands model to use, from MODEL_PROVIDER / OLLAMA_* / BEDROCK_*. Shared with the agent."""
    provider = _provider()
    if provider == "ollama":
        from strands.models.ollama import OllamaModel
        return OllamaModel(
            os.environ.get("OLLAMA_HOST") or DEFAULT_OLLAMA_HOST,
            model_id=os.environ.get("OLLAMA_MODEL") or DEFAULT_OLLAMA_MODEL,
            temperature=0,
            keep_alive="30m",  # loading a model takes seconds; keep it warm through counting night
            # Transcripts are short; a smaller context window saves a few hundred MB on 8 GB laptops.
            options={"num_ctx": int(os.environ.get("OLLAMA_NUM_CTX") or "2048")},
        )
    if provider == "bedrock":
        from strands.models import BedrockModel
        return BedrockModel(
            model_id=os.environ["BEDROCK_MODEL_ID"],
            region_name=os.environ.get("BEDROCK_REGION") or os.environ.get("AWS_REGION"),
            temperature=0,
        )
    raise ValueError(f"unknown MODEL_PROVIDER {provider!r} (expected 'ollama' or 'bedrock')")


class StrandsClient:
    def __init__(self, model=None):
        self.model = model or model_from_env()

    async def _structured(self, system: str, transcript: str) -> _Entries:
        messages = [{"role": "user", "content": [{"text": transcript}]}]
        result = None
        async for event in self.model.structured_output(_Entries, messages, system_prompt=system):
            if "output" in event:
                result = event["output"]
        if result is None:
            raise ExtractionError("model returned no structured output")
        return result

    def call(self, system: str, transcript: str, tool: dict) -> dict:
        # `tool` describes the same shape as _Entries; the schema goes to the model via the pydantic class.
        try:
            entries = asyncio.run(self._structured(system, transcript))
        except (ValidationError, ValueError) as err:
            raise ExtractionError(f"unusable model output: {err}") from err
        return entries.model_dump()
