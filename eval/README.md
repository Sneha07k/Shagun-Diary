# Resolver evaluation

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
- **Ask rate:** how often the user has to confirm. The top option is pre-selected, so a correct ask costs one tap.

## Results (synthetic set, 40 utterances)

| Version | Wrong merge | Duplicate | Ask |
|---|---|---|---|
| v1: new family whenever top score < 0.50 | 0.0% | 22.5% | 52.5% |
| v2: weak but *uncontradicted* matches are offered, not discarded | **0.0%** | **2.5%** | 72.5% |

The remaining duplicate ("Pinky ki saas" vs the family recorded as "Pinky ke sasural wale") needs relation synonyms. That's a known limitation.

**Auto-link threshold:** on this set, lowering it from 0.85 to 0.70 would cut the ask rate to about 42% with no wrong merges. We kept 0.85 because the synthetic set has no case of a *new* family that shares a surname and locality with an existing one ("a different Sharma from Rohini"), and that is exactly the case a lower threshold would get wrong. We'll revisit this with real data.
