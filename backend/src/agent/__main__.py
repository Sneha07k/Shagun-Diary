"""Ask the agent a question against sample_ledger.json:

    cd backend/src
    set FAKE_AGENT=1                       (offline; or set BEDROCK_MODEL_ID + AWS_REGION for the real agent)
    python -m agent "Sharma ji Rohini wale ko kitna dena hai?"
"""

import json
import sys
from pathlib import Path

from agent.ledger import MemoryLedger
from agent.service import answer
from models import Family


def sample_ledger() -> MemoryLedger:
    data = json.loads((Path(__file__).parent / "sample_ledger.json").read_text(encoding="utf-8"))
    return MemoryLedger([Family(**f) for f in data["families"]], data["entries"])


if __name__ == "__main__":
    print(json.dumps(answer(" ".join(sys.argv[1:]), sample_ledger()), ensure_ascii=False, indent=2))
