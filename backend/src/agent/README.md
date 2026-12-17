# agent/ — "Kitna dena hai?" (owner: Ishita)

Answers "how much shagun should we give this family?" from the household's ledger,
with the past entries it used as sources. Never invents an amount: no history, no suggestion.

| File | What |
|---|---|
| `suggest.py` | Amount rule: their latest gift to us, rounded up to a customary amount (1,100 / 2,100 / 5,100 …). |
| `tools.py` | `search_families` (Sneha's `resolve()`), `get_history`, `suggest_for`. Plain Python. |
| `offline.py` | Answers without Bedrock (`FAKE_AGENT=1`): finds ledger names in the question, runs the tools. |
| `assistant.py` | The real agent: Strands Agents + Bedrock, same tools, same response shape. |
| `service.py` | `answer(question, ledger)`: picks offline or Bedrock. Handlers call only this. |
| `ledger.py` | What the agent reads. `handlers/ask.py` adapts Samidha's Store to it. |
| `sample_ledger.json` | Made-up household for local runs and the frontend mocks. |
| `eval/` | 32 labelled questions, scored for wrong advice and accuracy: `python -m agent.eval`. Results in `eval/README.md`. |

**Which family?** For a question, the top match is used if nothing contradicts it and it
clearly leads the runner-up. That's looser than auto-linking an entry, on purpose: a wrong
guess in an answer is visible ("Rakesh Sharma ne ...") and harmless; a wrong link corrupts
the ledger. Ties ("Sharma ji" with two Sharmas) get "Kaun se? ... ya ...?".

## Run

```
cd backend
.venv\Scripts\activate
pytest tests/test_agent.py
cd src
set FAKE_AGENT=1
python -m agent "Sharma ji Rohini wale ko kitna dena hai?"
```

For the real agent: `pip install strands-agents`, unset `FAKE_AGENT`, set `BEDROCK_MODEL_ID`
and `AWS_REGION`, and have AWS credentials configured.

## API: `POST /ask` (`handlers/ask.py`)

Body `{"question": "..."}` (≤500 chars) → `{question, answer, suggested_amount, family, candidates, sources, mode}`.
Example responses: `frontend/src/features/ask/mock-ask.json`.

### For Samidha's `template.yaml`

- Function: handler `handlers.ask.handler`, route `POST /ask` with the Cognito authorizer,
  timeout 30 s (the agent makes several Bedrock calls), memory 512 MB.
- Env: `BEDROCK_MODEL_ID`, `BEDROCK_REGION`, `FAKE_AGENT=1` until Bedrock access works.
- Permissions: read the DynamoDB table; `bedrock:InvokeModel` and
  `bedrock:InvokeModelWithResponseStream` (Strands streams responses).
- Dependency: add `strands-agents` to `backend/layers/deps/requirements.txt`.
