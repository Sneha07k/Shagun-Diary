# Agent evaluation (owner: Ishita)

How well does "Kitna dena hai?" answer, and does it ever give **wrong advice**?

```
cd backend/src
..\.venv\Scripts\python -m agent.eval          # offline answerer
..\.venv\Scripts\python -m agent.eval -v       # every question
..\.venv\Scripts\python -m agent.eval --model  # the model reads the question (set MODEL_PROVIDER=ollama)
```

## Data (synthetic)

| File | What |
|---|---|
| `ledger.json` | 12 families copied from Sneha's `eval/ledger.json` (two Sharmas, two Singhs, Agarwal vs Aggarwal), with made-up shagun entries. |
| `questions.jsonl` | 41 questions written by Ishita, labelled with the right outcome. Not asked by real families. |

Kinds of question: should answer (29), should ask "kaun se?" (4), known family but no gift received (3),
not in the ledger (5). Includes Devanagari, a spelling variant ("Aggarwal") and a family known through
someone else ("Pinky ke sasural wale").

## Metrics

- **Wrong advice:** an amount for the wrong family, a made-up amount with no history, a guess when
  the name was ambiguous, or an amount in the answer *text* that isn't in the ledger (the text is what
  the Ask screen shows). The number that matters; should be 0.
- **Answer accuracy:** answerable questions answered with the right family and amount.
- **Over-cautious:** asked or gave up although it could have answered. Safe, but the user asks again.

## Results

| Version | Questions | Wrong advice | Answer accuracy | Over-cautious |
|---|---|---|---|---|
| Offline v1 | 25 | 0.0% | 94.1% (16/17) | 4.0% |
| Offline v2: also match the linked person ("Pinky ke ...") | 25 | 0.0% | 100% (17/17) | 0.0% |
| Offline v2 + 7 held-out questions, not tuned on | 32 | 0.0% | 95.7% (22/23) | 3.1% |

### With a model (llama3.2:3b on Ollama, CPU laptop, 18 Dec)

| Version | Questions | Wrong advice | Answer accuracy | Time |
|---|---|---|---|---|
| Tool-calling Strands agent (model picks the tools and writes the answer) | 32 | 19/32 answers state an amount the tools never looked up* | 0% (0/23) | ~30 s / question |
| Model reads the question, code answers (v1) | 32 | 0.0% | 60.9% (14/23) | ~7 s |
| v2: `"null"` text treated as empty, Sneha's `tidy_identity()`, ledger words win | 32 | 0.0% | 78.3% (18/23) | ~5 s |
| v2 on 9 new questions (`held_out_2`), written before v2 ran | 9 | 0.0% | 83.3% (5/6) | |
| **v3 (shipped): ledger words first, model only when they find nothing** | 32 | **0.0%** | **95.7% (22/23)** | instant / ~7 s |
| v3 on `held_out_2` | 9 | **0.0%** | **83.3% (5/6)** (offline: 66.7%) | |
| **v3, all questions** | 41 | **0.0%** | **93.1% (27/29)** (offline: 89.7%) | 37 s for all 41 |

\* At the time the eval only checked the `suggested_amount` field, so it reported 0% wrong advice even
though the answer text (what the Ask screen shows) said things like "Kapoor sahab ko 10,000 dena hai" for a
family not in the ledger. The eval now also counts any amount in the text that isn't from the ledger.

**What the model adds:** questions the ledger words can't match, e.g. Devanagari "अग्रवाल जी करोल बाग वाले"
or words run together ("Sharmaji Rohiniwale"). On questions they can match, offline was already right,
and letting the model add fields made clear matches look unsure (v2: "Sunil Sharma" → "Kaun se?"), hence v3.

**Honesty notes:** v2 fixes were made after seeing v1 on the same 32 questions. The 9 `held_out_2`
questions were written before v2 ran, but v3's rule was chosen after seeing v2 on them, so v3's
held-out number is no longer clean. A fresh set of real questions is the honest next test.
Remaining v3 misses: "Office wale Sharma ji" (asks Rakesh or Sunil: safe) and "पिंकी के ससुराल वालों"
(the model misreads it; asks between two wrong families: safe, but unhelpful).

**Caveat (offline rows):** the same person wrote the questions and the code, and offline v2 was fixed
after seeing offline v1's failure, so the 25-question score flatters it. The 7 held-out questions (`"set": "held_out"`) were added
after v2 and scored once without changes; that row is the honest one.

Offline's remaining miss: "Office wale Sharma ji" asks Rakesh or Sunil, because offline matching only
recognises a whole relation phrase ("papa ke office wale"). Safe, not wrong.

Next: real questions from family members, as with the resolver's `utterances_real.jsonl`.
