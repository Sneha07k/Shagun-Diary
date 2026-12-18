"""Run extraction on long, messy utterances: self-corrections, negation, two envelopes
in one sentence, uncertainty. Checks what matters on counting night:

- amounts: right number of envelopes, each with the right amount
- key: the main identifying word (a name, or a relation like "bua") was captured somewhere
- locality: when the speaker rules one place out ("Dwarka wale nahi, Rohini wale"), the right one was kept
- review: entries with no name, or a speaker who wasn't sure, are flagged for the user

    backend\\.venv\\Scripts\\python eval\\run_hard_cases.py [model]
"""

import json
import os
import sys
import time
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent / "backend" / "src"))

from extraction import extract_entries  # noqa: E402
from resolver.normalise import normalise_locality, phonetic_key  # noqa: E402

IDENTITY = ("given_name", "surname", "linked_person", "relation")


def key_found(mentions, key) -> bool:
    if key is None:
        return True
    want = phonetic_key(key)
    return any(want in phonetic_key(getattr(m, f) or "") for m in mentions for f in IDENTITY)


def main(model: str) -> None:
    os.environ["MODEL_PROVIDER"] = "ollama"
    os.environ["OLLAMA_MODEL"] = model
    cases = [json.loads(line) for line in (HERE / "hard_cases.jsonl").read_text(encoding="utf-8").splitlines()
             if line.strip()]
    totals = {"amounts": 0, "key": 0, "locality": 0, "locality_cases": 0, "review": 0, "review_cases": 0}

    for n, case in enumerate(cases, start=1):
        t = time.perf_counter()
        mentions = extract_entries(case["said"])
        amounts = [m.amount for m in mentions]
        checks = {"amounts": amounts == case["amounts"], "key": key_found(mentions, case["key"])}
        if case.get("locality"):
            totals["locality_cases"] += 1
            checks["locality"] = any(normalise_locality(m.locality or "") == normalise_locality(case["locality"])
                                     for m in mentions)
        if case.get("review"):
            totals["review_cases"] += 1
            checks["review"] = any(m.needs_review for m in mentions)
        for name, ok in checks.items():
            totals[name] += ok
        marks = " ".join(f"{name}{'✓' if ok else '✗'}" for name, ok in checks.items())
        print(f"[{n}/{len(cases)} {time.perf_counter() - t:5.1f}s] {marks} | {case['said']}", flush=True)
        if not all(checks.values()):
            for m in mentions:
                fields = {f: getattr(m, f) for f in ("given_name", "surname", "locality", "relation", "linked_person")}
                print(f"      got amount={m.amount} review={m.needs_review} "
                      + " ".join(f"{k}={v!r}" for k, v in fields.items() if v), flush=True)
            print(f"      want amounts={case['amounts']} key={case['key']!r}"
                  + (f" locality={case['locality']!r}" if case.get("locality") else ""), flush=True)

    n = len(cases)
    print(f"\nModel: {model}  ({n} hard utterances)")
    print(f"  Envelopes and amounts correct : {totals['amounts']}/{n}")
    print(f"  Key name/relation captured    : {totals['key']}/{n}")
    print(f"  Right place kept              : {totals['locality']}/{totals['locality_cases']}")
    print(f"  Flagged for review when needed: {totals['review']}/{totals['review_cases']}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "llama3.2:3b")
