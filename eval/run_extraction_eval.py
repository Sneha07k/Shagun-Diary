"""Compare extraction models on the labelled utterances.

Runs each utterance through extract_entries() with a real model, and checks the
identity fields and the amount against the labels. Also runs batches of five
utterances as one transcript, to check that envelopes are split correctly.

    backend\\.venv\\Scripts\\python eval\\run_extraction_eval.py llama3.2:3b [--skip 10] [--limit 10] [-v]
"""

import json
import os
import sys
import time
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent / "backend" / "src"))

from extraction import extract_entries  # noqa: E402
from extraction.amounts import parse_amount  # noqa: E402
from resolver.normalise import normalise_locality, phonetic_key, strip_honorifics  # noqa: E402

FIELDS = {
    "given_name": phonetic_key,
    "surname": phonetic_key,
    "locality": normalise_locality,
    "relation": strip_honorifics,
    "linked_person": phonetic_key,
}
BATCH = 5


def expected_amount(said: str):
    """The labelled amount: the longest span of the utterance that parses as an amount."""
    words, best = said.split(), (None, 0)
    for i in range(len(words)):
        for j in range(len(words), i, -1):
            amount = parse_amount(" ".join(words[i:j]))
            if amount and j - i > best[1]:
                best = (amount, j - i)
    return best[0]


def _lone_name(fields: dict):
    names = [fields.get("given_name"), fields.get("surname")]
    present = [n for n in names if n]
    return present[0] if len(present) == 1 else None


def field_errors(mention, expected: dict) -> list[str]:
    errors = []
    # A single spoken name may land in either slot; the resolver checks both, so we do too.
    got_fields = {"given_name": mention.given_name, "surname": mention.surname}
    want_lone, got_lone = _lone_name(expected), _lone_name(got_fields)
    skip = set()
    if want_lone and got_lone:
        skip = {"given_name", "surname"}
        if phonetic_key(want_lone) != phonetic_key(got_lone):
            errors.append(f"name: want {want_lone!r}, got {got_lone!r}")
    for field, norm in FIELDS.items():
        if field in skip:
            continue
        want = expected.get(field)
        got = getattr(mention, field)
        if bool(want) != bool(got) or (want and norm(want) != norm(got)):
            errors.append(f"{field}: want {want!r}, got {got!r}")
    return errors


def main(model: str, skip: int, limit: int | None, verbose: bool) -> None:
    os.environ["MODEL_PROVIDER"] = "ollama"
    os.environ["OLLAMA_MODEL"] = model
    cases = [json.loads(line) for line in (HERE / "utterances_synthetic.jsonl").read_text(encoding="utf-8").splitlines()
             if line.strip()][skip:][:limit]

    names_ok = amounts_ok = review = 0
    started = time.perf_counter()
    for n, case in enumerate(cases, start=1):
        t = time.perf_counter()
        [*mentions] = extract_entries(case["said"])
        mention = mentions[0]
        errors = field_errors(mention, case["mention"])
        amount_ok = mention.amount == expected_amount(case["said"])
        names_ok += not errors
        amounts_ok += amount_ok
        review += mention.needs_review
        ok = not errors and amount_ok and len(mentions) == 1
        extra = f" (split into {len(mentions)})" if len(mentions) != 1 else ""
        detail = "" if ok else f": amount {mention.amount}; " + "; ".join(errors)
        print(f"[{n}/{len(cases)} {time.perf_counter() - t:5.1f}s] {'✓' if ok else '✗'} {case['said']!r}{extra}{detail}",
              flush=True)
    single_time = (time.perf_counter() - started) / len(cases)

    batches = [cases[i:i + BATCH] for i in range(0, len(cases), BATCH)]
    split_ok = 0
    started = time.perf_counter()
    for batch in batches:
        transcript = ". ".join(c["said"] for c in batch) + "."
        mentions = extract_entries(transcript)
        want = [expected_amount(c["said"]) for c in batch]
        got = [m.amount for m in mentions]
        split_ok += got == want
        print(f"[batch] {'✓' if got == want else '✗'} want amounts {want}, got {got}", flush=True)
    batch_time = (time.perf_counter() - started) / len(batches)

    n = len(cases)
    print(f"\nModel: {model}")
    print(f"  Names/places/relations all correct : {names_ok}/{n}  ({names_ok / n:.0%})")
    print(f"  Amount correct                     : {amounts_ok}/{n}  ({amounts_ok / n:.0%})")
    print(f"  Flagged for review                 : {review}/{n}")
    print(f"  Batches split correctly ({BATCH} each)  : {split_ok}/{len(batches)}")
    print(f"  Time: {single_time:.1f}s per envelope, {batch_time:.1f}s per batch of {BATCH}")


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if a != "-v"]
    opts = {"--skip": 0, "--limit": None}
    for flag in opts:
        if flag in args:
            i = args.index(flag)
            opts[flag] = int(args[i + 1])
            del args[i:i + 2]
    main(args[0] if args else "llama3.2:3b", opts["--skip"], opts["--limit"], verbose="-v" in sys.argv)
