"""Try extraction against real Bedrock:

    cd backend/src
    set BEDROCK_MODEL_ID=<model id>
    python -m extraction "Sharma ji Rohini wale ikkis sau aur mithai. Sunita bua 5100."
"""

import json
import sys
from dataclasses import asdict

from extraction import extract_entries

if __name__ == "__main__":
    for mention in extract_entries(" ".join(sys.argv[1:])):
        print(json.dumps(asdict(mention), ensure_ascii=False, indent=2))
