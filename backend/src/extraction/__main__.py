"""Try extraction against a real model (local Ollama by default):

    ollama serve                      (if Ollama isn't already running)
    cd backend/src
    python -m extraction "Sharma ji Rohini wale ikkis sau aur mithai. Sunita bua 5100."

Choose the model with OLLAMA_MODEL, or MODEL_PROVIDER=bedrock + BEDROCK_MODEL_ID.
"""

import json
import sys
from dataclasses import asdict

from extraction import extract_entries

if __name__ == "__main__":
    for mention in extract_entries(" ".join(sys.argv[1:])):
        print(json.dumps(asdict(mention), ensure_ascii=False, indent=2))
