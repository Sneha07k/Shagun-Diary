# Evaluation

1. **Resolver:** given the extracted fields, does it pick the right family? (40 synthetic utterances)
2. **Extraction:** does a local model, through Strands Agents, pull the right fields out of the spoken words? (same 40)
3. **Real utterances:** 15 envelopes as family members actually described them, including self-corrections

---

# 1. Resolver evaluation

Measures how well the identity resolver answers "which Sharma ji is this?".

```
backend\.venv\Scripts\python eval\run_eval.py          # summary + failures
backend\.venv\Scripts\python eval\run_eval.py -v       # every utterance
backend\.venv\Scripts\python eval\run_eval.py eval\utterances_real.jsonl
```

It simulates a counting night. Utterances are resolved in order against [`ledger.json`](ledger.json), and after each one the "user" confirms the correct family. So aliases are learned and new families are created, just as in the app.

## Data

| File | What it is |
|---|---|
| `ledger.json` | Starting ledger of 12 families, with deliberate confusers: two Sharmas, two Singhs, Agarwal vs Aggarwal, Devanagari surnames |
| `utterances_synthetic.jsonl` | **Synthetic.** 40 utterances written by the team to imitate how families describe envelopes. Not recorded speech |
| `utterances_real.jsonl` | Real utterances collected from family members *(to be added)* |

Each line has the extracted fields (`mention`) and the correct answer (`expected`). An `expected` id that isn't in the ledger means "this is a new family".

## Metrics

- **Wrong-merge rate:** linked automatically to the wrong family. This is the most important number, because a wrong merge silently corrupts the ledger.
- **Duplicate rate:** created a new family when the right one already existed.
- **Ask rate:** how often the user has to confirm. The likely families are listed with reasons, so a correct ask costs one tap to pick the right one.

## Results (synthetic set, 40 utterances)

| Version | Wrong merge | Duplicate | Ask |
|---|---|---|---|
| v1: new family whenever top score < 0.50 | 0.0% | 22.5% | 52.5% |
| v2: weak but *uncontradicted* matches are offered, not discarded | **0.0%** | **2.5%** | 72.5% |

The remaining duplicate ("Pinky ki saas" vs the family recorded as "Pinky ke sasural wale") needs relation synonyms. That's a known limitation.

**Auto-link threshold:** on this set, lowering it from 0.85 to 0.70 would cut the ask rate to about 42% with no wrong merges. We kept 0.85 because the synthetic set has no case of a *new* family that shares a surname and locality with an existing one ("a different Sharma from Rohini"), and that is exactly the case a lower threshold would get wrong. We'll revisit this with real data.

---

# 2. Extraction evaluation

```
backend\.venv\Scripts\python eval\run_extraction_eval.py llama3.2:3b --limit 10    # tuning split
backend\.venv\Scripts\python eval\run_extraction_eval.py llama3.2:3b --skip 10     # held-out split
```

Each utterance goes through `extract_entries()` with a real local model (Ollama, through Strands Agents). We check the identity fields (first name, surname, place, relation, linked person) and the amount against the labels. Utterances are also sent in batches of five as one transcript, to check that envelopes are split correctly.

- A single spoken name may land in either the first-name or surname slot. The resolver checks both, so the eval does too.
- Labelled amounts were derived from the words and checked by hand.
- Run on an 8 GB laptop, CPU only, with other apps open.

## Method: tune on 10, report on 30

The first 10 utterances were used to find and fix mistakes. The other 30 were **not looked at** until the final run, and **no rules were added after seeing them**.

On the tuning split, both 3B models got only **2/10** utterances' names right. The mistakes followed patterns: honorifics stored as names ("ji" as a relation, "uncle" as a surname), relation words as names ("mama" as a surname), "Pinky ke sasural wale" read as surname "Pinky", and "gyarah hazaar" returned as 180000. Instead of trusting the model, we added rule-based cleanup after it ([`tidy.py`](../backend/src/extraction/tidy.py)). When the amount parser fully understands the spoken words and the model disagrees, the parser wins and the entry is flagged. The resolver also checks a lone name against both slots.

## Results (held-out split, 30 utterances)

| Model | Names, places, relations all correct | Amount correct | Batches split correctly | Time per envelope |
|---|---|---|---|---|
| **llama3.2:3b** (chosen) | **25/30 (83%)** | **30/30** | 5/6 | 15.2 s |
| qwen2.5:3b | 23/30 (77%) | 30/30 | 5/6 (one envelope dropped) | 12.1 s |

For comparison, on the tuning split *before* the cleanup, both models scored 2/10 on names. After it, llama3.2:3b scored 10/10 and qwen2.5:3b 8/10, but those numbers are optimistic, because the rules were written against those cases.

**We chose llama3.2:3b** for better names and no dropped envelopes. qwen2.5:3b is about 20% faster.

## Known mistakes (left unfixed, to keep the held-out set honest)

| Said | Mistake | Effect in the app |
|---|---|---|
| "Singh sahab…", "Khanna sahab…" | "sahab" garbled to a relation "sabha" | a weak, wrong relation; the review screen shows it |
| "Suresh Sharma Rohini", "राकेश शर्मा जी" | first name dropped | the resolver asks instead of auto-linking; "Suresh" might be offered Rakesh Sharma as a candidate, which the user rejects |
| "Neha didi ke sasural wale" | "didi" read as a locality "did" | locality conflict lowers scores; no wrong merge |
| Batch of 5 starting "Aggarwal ji Karol Bagh 1100" | first amount read as 2100 | wrong amount on review screen; the user corrects it |

None of these can cause a silent wrong merge on their own, because the resolver only auto-links on strong, uncontradicted evidence, and every entry passes through the review screen.

**Limitations:** synthetic utterances, typed rather than spoken (no speech-recognition errors), and a 40-item set. Real recorded utterances are the next step.

---

# 3. Real utterances from family

```
backend\.venv\Scripts\python eval\run_hard_cases.py llama3.2:3b
```

[`hard_cases.jsonl`](hard_cases.jsonl) holds **15 utterances collected from family members**: how they actually describe envelopes on counting night, written down as said. They're much longer and messier than our synthetic set. Five of them contain a **self-correction** (*"ek sau ek nahi, gyarah sau"*, *"Dwarka wale Sharma nahi, Rohini wale"*). Since that's a real feature of how people talk, we report it separately rather than dropping it.

Each is checked for what matters on counting night: the right number of envelopes with the right amounts, whether the main name or relation was captured, whether the right place was kept after a negation, and whether unsure entries were flagged for review. **No rules were changed after seeing these.**

## Results (llama3.2:3b)

| | Normal (10) | Self-corrections (5) |
|---|---|---|
| Envelopes and amounts correct | **8/10** | 2/5 |
| Key name or relation captured | **10/10** | **5/5** |
| Right place kept after "X wale nahi, Y wale" | — | **2/2** |
| Flagged for review when the speaker was unsure | — | 2/3 |

It captured **the main name or relation in 15 of 15**, including long conversational sentences (*"Arey ye Sharma ji ke yahan se aaya hai, Rohit ke papa wale, gyarah hazaar"*).

## What failed

| Said | What happened |
|---|---|
| "…ek ikyavan sau ka aur ek gyarah sau ka" (two envelopes in one sentence) | read as one envelope with no amount; flagged for review |
| "…gyarah sau ek diye hain" / "Ek sau ek nahi ji, gyarah sau ek" | no amount, although our parser understands the words: the model didn't pass the spoken amount on |
| "…paanch sau ek" (₹501) | returned **25**, not flagged |
| "Ye shayad Sharma ji ka hai, nahi nahi, Verma ji ka hai" (no amount said) | ⚠️ the model **invented ₹2,100 and "Rohini"**, not flagged |

**The last row is a hallucination.** It's the main reason every entry goes through the review screen, with the amount editable, before anything is saved. Extraction makes a draft; the family confirms it.

**Next steps:** when the model returns no amount, fall back to parsing the transcript text; handle "X nahi, Y" corrections; split "ek … aur ek …" into two envelopes. We haven't done these yet, so the numbers above stay a fair test.
