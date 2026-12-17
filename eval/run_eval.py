"""Evaluate the identity resolver on labelled utterances.

Simulates a counting night: utterances are processed in order, and after each
one the "user" confirms the correct answer, so aliases are learned and new
families are created just as they would be in the app.

    backend\\.venv\\Scripts\\python eval\\run_eval.py [utterances.jsonl] [-v]
"""

import json
import sys
from collections import Counter
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent / "backend" / "src"))

from models import Family, Mention  # noqa: E402
from resolver import learn_alias, resolve  # noqa: E402

OUTCOMES = {
    "auto_correct": "linked automatically to the right family",
    "wrong_merge": "linked automatically to the WRONG family",
    "ask_ok": "asked the user; right answer was offered",
    "ask_miss": "asked the user; right family NOT offered",
    "new_correct": "created a new family, correctly",
    "duplicate": "created a new family, but it already existed",
}


def load(path: Path):
    families = [Family(**f) for f in json.loads((HERE / "ledger.json").read_text(encoding="utf-8"))]
    cases = [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]
    return families, cases


def classify(result, expected: str, known_ids: set[str]) -> str:
    exists = expected in known_ids
    top = result.candidates[0].family_id if result.candidates else None
    if result.decision == "auto_link":
        return "auto_correct" if top == expected else "wrong_merge"
    if result.decision == "ask_user":
        offered = {c.family_id for c in result.candidates}
        # "New family" is always an option on the review screen
        return "ask_ok" if (expected in offered or not exists) else "ask_miss"
    return "duplicate" if exists else "new_correct"


def family_from(mention: Mention, family_id: str) -> Family:
    name = " ".join(p for p in (mention.given_name, mention.surname) if p) or mention.raw_text
    return Family(
        family_id=family_id,
        display_name=name,
        surname=mention.surname,
        given_names=[mention.given_name] if mention.given_name else [],
        locality=mention.locality,
        relation=mention.relation,
        linked_to=mention.linked_person,
    )


def run(path: Path, verbose: bool) -> Counter:
    families, cases = load(path)
    counts: Counter = Counter()

    for case in cases:
        mention = Mention(raw_text=case["said"], **case["mention"])
        expected = case["expected"]
        by_id = {f.family_id: f for f in families}

        result = resolve(mention, families)
        outcome = classify(result, expected, set(by_id))
        counts[outcome] += 1

        if verbose or outcome in ("wrong_merge", "ask_miss", "duplicate"):
            shown = ", ".join(f"{c.family_id} {c.score:.2f}" for c in result.candidates) or "-"
            flag = "  " if outcome in ("auto_correct", "ask_ok", "new_correct") else "✗ "
            print(f"{flag}{outcome:<12} {case['said']!r} → expected {expected} | {result.decision}: {shown}")

        # Simulate the user confirming the right answer
        if expected in by_id:
            families = [learn_alias(f, mention) if f.family_id == expected else f for f in families]
        else:
            families.append(learn_alias(family_from(mention, expected), mention))

    return counts


def report(counts: Counter) -> None:
    total = sum(counts.values())
    print(f"\n{total} utterances\n")
    for key, label in OUTCOMES.items():
        print(f"  {counts[key]:>3}  {counts[key] / total:6.1%}  {key:<12} {label}")
    asked = counts["ask_ok"] + counts["ask_miss"]
    print(f"\n  Wrong-merge rate : {counts['wrong_merge'] / total:.1%}   (most important: should be ~0)")
    print(f"  Duplicate rate   : {counts['duplicate'] / total:.1%}")
    print(f"  Ask rate         : {asked / total:.1%}   (how often we bother the user)")


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if a != "-v"]
    path = Path(args[0]) if args else HERE / "utterances_synthetic.jsonl"
    report(run(path, verbose="-v" in sys.argv))
