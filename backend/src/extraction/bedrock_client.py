"""Amazon Bedrock client for extraction, using the Converse API with a forced tool call."""

import os
from typing import Optional

from extraction.parse import ExtractionError


class BedrockClient:
    def __init__(self, model_id: Optional[str] = None, region: Optional[str] = None):
        import boto3  # available in Lambda; locally from requirements-dev.txt

        self.model_id = model_id or os.environ["BEDROCK_MODEL_ID"]
        self.bedrock = boto3.client("bedrock-runtime", region_name=region or os.environ.get("AWS_REGION"))

    def call(self, system: str, transcript: str, tool: dict) -> dict:
        response = self.bedrock.converse(
            modelId=self.model_id,
            system=[{"text": system}],
            messages=[{"role": "user", "content": [{"text": transcript}]}],
            toolConfig={"tools": [{"toolSpec": tool}], "toolChoice": {"tool": {"name": tool["name"]}}},
            inferenceConfig={"temperature": 0, "maxTokens": 4096},
        )
        for block in response["output"]["message"]["content"]:
            if "toolUse" in block:
                return block["toolUse"]["input"]
        raise ExtractionError("model did not call the tool")
