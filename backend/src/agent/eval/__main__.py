"""Score the agent on labelled questions against a synthetic ledger.

    cd backend/src
    python -m agent.eval            # offline answerer (no Bedrock)
    python -m agent.eval -v         # every question
    python -m agent.eval --agent    # the Strands agent (needs a model configured)

Wrong advice is the number that matters: an amount for the wrong family, an
amount made up without history, or a guess when the name was ambiguous.
Asking "kaun se?" or saying "no history" when unsure is safe; guessing is not.
"""

import json
import os
import sys
from collections import Counter
from pathlib import Path

from agent.ledger import MemoryLedger
from models import Family

HERE = Path(__file__).parent

OUTCOMES = {
    "correct": "right family, right amount",
    "safe_ask": "asked 'kaun se?' when the name was ambiguous",
    "safe_no_history": "said there's no history, correctly",
    "safe_unknown": "said the family isn't in the ledger, correctly",
    "over_cautious": "asked or gave up although it could have answered",
    "wrong_family": "WRONG ADVICE: amount for the wrong family",
    "wrong_amount": "WRONG ADVICE: right family, wrong amount",
    "guessed": "WRONG ADVICE: picked one family when it should have asked",
    "invented": "WRONG ADVICE: suggested an amount with no history",
}
WRONG_ADVICE = {"wrong_family", "wrong_amount", "guessed", "invented"}


def load_ledger() -> MemoryLedger:
    data = json.loads((HERE / "ledger.json").read_text(encoding="utf-8"))
    return MemoryLedger([Family(**f) for f in data["families"]], data["entries"])


def load_questions() -> list[dict]:
    lines = (HERE / "questions.jsonl").read_text(encoding="utf-8").splitlines()
    return [json.loads(line) for line in lines if line.strip()]


def classify(case: dict, out: dict) -> str:
    family = (out.get("family") or {}).get("family_id")
    amount = out.get("suggested_amount")
    expect = case["expect"]
    if expect == "answer":
        if amount is None:
            return "wrong_family" if family and family != case["family"] else "over_cautious"
        if family != case["family"]:
            return "wrong_family"
        return "correct" if amount == case["amount"] else "wrong_amount"
    if amount is not None:
        return "guessed" if expect == "ask" else "invented"
    if expect == "ask":
        return "guessed" if family else "safe_ask"
    if expect == "no_history":
        return "wrong_family" if family and family != case["family"] else "safe_no_history"
    return "safe_unknown"


def evaluate(answer, ledger=None, questions=None) -> list[tuple[dict, dict, str]]:
    ledger = ledger or load_ledger()
    results = []
    for case in questions or load_questions():
        out = answer(case["q"], ledger)
        results.append((case, out, classify(case, out)))
    return results


def summary(results) -> dict:
    counts = Counter(outcome for _, _, outcome in results)
    answerable = sum(1 for case, _, _ in results if case["expect"] == "answer")
    total = len(results)
    return {
        "questions": total,
        "wrong_advice_rate": sum(counts[o] for o in WRONG_ADVICE) / total,
        "answer_accuracy": counts["correct"] / answerable if answerable else 0.0,
        "over_cautious_rate": counts["over_cautious"] / total,
        "counts": dict(counts),
    }


def main(argv: list[str]) -> None:
    verbose = "-v" in argv
    if "--agent" in argv:
        from agent.assistant import answer_with_agent as answer
    else:
        from agent.offline import answer_offline as answer
    results = evaluate(answer)
    s = summary(results)

    print(f"{s['questions']} questions ({'agent' if '--agent' in argv else 'offline'})\n")
    for outcome, meaning in OUTCOMES.items():
        if s["counts"].get(outcome):
            print(f"  {s['counts'][outcome]:>3}  {meaning}")
    print(f"\nWrong advice:     {s['wrong_advice_rate']:.1%}   (most important; should be 0)")
    print(f"Answer accuracy:  {s['answer_accuracy']:.1%}   (answerable questions answered right)")
    print(f"Over-cautious:    {s['over_cautious_rate']:.1%}   (safe, but the user has to ask again)\n")

    for case, out, outcome in results:
        if verbose or outcome not in {"correct", "safe_ask", "safe_no_history", "safe_unknown"}:
            print(f"[{outcome}] {case['q']}\n    -> {out['answer']}")


if __name__ == "__main__":
    os.environ.setdefault("PYTHONIOENCODING", "utf-8")
    sys.stdout.reconfigure(encoding="utf-8")
    main(sys.argv[1:])
