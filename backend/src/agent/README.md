# agent/ — "Kitna dena hai?" (owner: Ishita)

Answers "how much shagun should we give this family?" from the household's ledger,
with the past entries it used as sources. Never invents an amount: no history, no suggestion.

| File | What |
|---|---|
| `suggest.py` | Amount rule: their latest gift to us, rounded up to a customary amount (1,100 / 2,100 / 5,100 …). |
| `tools.py` | `search_families` (Sneha's `resolve()`), `get_history`, `suggest_for`. Plain Python. |
| `offline.py` | Answers without a model (`FAKE_AGENT=1`): finds ledger names in the question, runs the tools. `answer_for()` (lookup, amount, sentence) is shared with `assistant.py`. |
| `assistant.py` | With a model: the model (same as extraction, `extraction/strands_client.py`: local Ollama or Bedrock) only reads *who* the question is about, through Strands structured output. `answer_for()` does the rest, so every amount comes from the ledger. |
| `service.py` | `answer(question, ledger)`: picks offline or the model. Handlers call only this. |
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

With a model, unset `FAKE_AGENT`, then either:

- **Ollama (Plan B):** install Ollama, `ollama pull llama3.2:3b`, `pip install "strands-agents[ollama]"`,
  then `set MODEL_PROVIDER=ollama`. `OLLAMA_MODEL` (default `llama3.2:3b`), `OLLAMA_HOST` and
  `OLLAMA_NUM_CTX` are read by `model_from_env()`, shared with extraction.
- **Bedrock:** `pip install strands-agents`, set `BEDROCK_MODEL_ID` and `AWS_REGION`, and have AWS credentials configured.

Questions whose words match the ledger are answered without the model. For the others, if Ollama
isn't running or the model isn't pulled, `/ask` returns **503** saying which, rather than quietly
answering without the model. Eval results with llama3.2:3b, and why it isn't a tool-calling agent:
`eval/README.md`.

## API: `POST /ask` (`handlers/ask.py`)

Body `{"question": "..."}` (≤500 chars) → `{question, answer, suggested_amount, family, candidates, sources, mode}`.
Example responses: `frontend/src/features/ask/mock-ask.json`.

### For Samidha's `template.yaml`

- Function: handler `handlers.ask.handler`, route `POST /ask` with the Cognito authorizer,
  timeout 30 s (the agent makes several Bedrock calls), memory 512 MB.
- Env: `BEDROCK_MODEL_ID`, `BEDROCK_REGION`, `FAKE_AGENT=1` until Bedrock access works.
- Permissions: read the DynamoDB table; `bedrock:InvokeModel` and
  `bedrock:InvokeModelWithResponseStream` (Strands streams responses).
- Dependency: add `strands-agents[ollama]` to `backend/layers/deps/requirements.txt` (the extra is only the small `ollama` client; Bedrock still works).
- Plan B env (start-local): `MODEL_PROVIDER=ollama`, `OLLAMA_MODEL`, `OLLAMA_HOST=http://host.docker.internal:11434`.

## Envelope photos: `POST /photo` (`handlers/photo.py`)

Body `{"image": <base64 JPEG/PNG/WebP, under 4 MB>, "content_type": "image/jpeg"}` → `201 Session`,
like `/entries/text`; `session.transcript` is what was read. 422 if the envelope can't be read.
The photo is read into one line of text, then the existing pipeline does extraction and matching.

| Reader | How | Status |
|---|---|---|
| `FAKE_PHOTO=1` | fixed sample text | works now, no AWS |
| Amazon Bedrock | Converse API with the image, model from `BEDROCK_VISION_MODEL_ID` (else `BEDROCK_MODEL_ID`); must accept images | written and request shape tested; **not run yet** (waiting on AWS) |
| Plan B | a local vision model (Ollama) | not written; only `read_envelope()` changes |

For Samidha's `template.yaml`: handler `handlers.photo.handler`, route `POST /photo` with the Cognito
authorizer, timeout 30 s, memory 512 MB, env `FAKE_PHOTO=1` until Bedrock works (plus `BEDROCK_*`),
DynamoDB read/write like `/entries/text`, and `bedrock:InvokeModel`.

**Check before relying on it:** handwritten Hindi envelopes may read badly. Try 5 real photos first.
