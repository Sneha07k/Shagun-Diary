"""Transcript → list of Mentions."""

import logging
from typing import Optional, Protocol

from extraction.parse import ExtractionError, mentions_from_output
from extraction.prompt import SYSTEM_PROMPT, TOOL_SPEC
from models import Mention

log = logging.getLogger(__name__)

ATTEMPTS = 2


class ModelClient(Protocol):
    def call(self, system: str, transcript: str, tool: dict) -> dict:
        """Run the model with a forced tool call and return the tool's input."""
        ...


def extract_entries(transcript: str, client: Optional[ModelClient] = None) -> list[Mention]:
    if not transcript or not transcript.strip():
        return []
    if client is None:
        from extraction.strands_client import StrandsClient
        client = StrandsClient()  # provider chosen by MODEL_PROVIDER (ollama | bedrock)

    for attempt in range(1, ATTEMPTS + 1):
        try:
            return mentions_from_output(client.call(SYSTEM_PROMPT, transcript, TOOL_SPEC))
        except ExtractionError as err:
            log.warning("extraction attempt %d failed: %s", attempt, err)

    # Don't lose what was said: hand the whole transcript to the user to sort out.
    return [Mention(raw_text=transcript.strip(), needs_review=True)]
