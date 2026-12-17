# Agent evaluation (owner: Ishita)

How well does "Kitna dena hai?" answer, and does it ever give **wrong advice**?

```
cd backend/src
..\.venv\Scripts\python -m agent.eval          # offline answerer
..\.venv\Scripts\python -m agent.eval -v       # every question
..\.venv\Scripts\python -m agent.eval --agent  # the Strands agent, once a model is configured
```

## Data (synthetic)

| File | What |
|---|---|
| `ledger.json` | 12 families copied from Sneha's `eval/ledger.json` (two Sharmas, two Singhs, Agarwal vs Aggarwal), with made-up shagun entries. |
| `questions.jsonl` | 32 questions written by Ishita, labelled with the right outcome. Not asked by real families. |

Kinds of question: should answer (23), should ask "kaun se?" (3), known family but no gift received (2),
not in the ledger (4). Includes Devanagari, a spelling variant ("Aggarwal") and a family known through
someone else ("Pinky ke sasural wale").

## Metrics

- **Wrong advice:** an amount for the wrong family, a made-up amount with no history, or a guess when
  the name was ambiguous. The number that matters; should be 0.
- **Answer accuracy:** answerable questions answered with the right family and amount.
- **Over-cautious:** asked or gave up although it could have answered. Safe, but the user asks again.

## Results

| Version | Questions | Wrong advice | Answer accuracy | Over-cautious |
|---|---|---|---|---|
| Offline v1 | 25 | 0.0% | 94.1% (16/17) | 4.0% |
| Offline v2: also match the linked person ("Pinky ke ...") | 25 | 0.0% | 100% (17/17) | 0.0% |
| Offline v2 + 7 held-out questions, not tuned on | 32 | 0.0% | 95.7% (22/23) | 3.1% |
| Strands agent | 32 | *to run once a model is available* | | |

**Caveat:** the same person wrote the questions and the code, and v2 was fixed after seeing v1's
failure, so the 25-question score flatters it. The 7 held-out questions (`"set": "held_out"`) were added
after v2 and scored once without changes; that row is the honest one.

Remaining miss: "Office wale Sharma ji" asks Rakesh or Sunil, because offline matching only recognises
a whole relation phrase ("papa ke office wale"). Safe, not wrong. The LLM agent should handle this.

Next: real questions from family members, as with the resolver's `utterances_real.jsonl`.
