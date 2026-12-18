# Run Shagun Diary locally (Plan B)

One command starts the database, the API and the app on your laptop, using AWS's open-source tools:

| Part | Tool | Where |
|---|---|---|
| Database | **Amazon DynamoDB Local** (Docker image `amazon/dynamodb-local:3.3.2`) | `localhost:8100` |
| API + Lambda functions | **AWS SAM CLI**: `sam local start-api` with the same `template.yaml` we deploy | `localhost:3000` |
| App | Vite dev server | `localhost:5173` (or the next free port) |

## One-time setup

1. **Docker Desktop** (Windows needs WSL2) or **Finch**, running.
2. **AWS SAM CLI**: `winget install -e --id Amazon.SAM-CLI` (macOS: `brew install aws-sam-cli`).
3. **Python 3.13** and **Node 20+**.
4. **Ollama** (`winget install -e --id Ollama.Ollama`, or ollama.com), then `ollama pull llama3.2:3b` (about 2 GB). Not needed with `--offline`.
5. Backend venv, from `backend/`:
   ```
   py -3.13 -m venv .venv                        # macOS/Linux: python3.13 -m venv .venv
   .venv\Scripts\pip install -r requirements-dev.txt   # macOS/Linux: .venv/bin/pip ...
   ```

No AWS account or credentials are needed.

## Start

From the repo root:
```
.\start-local.ps1          # Windows (PowerShell)
./start-local.sh           # macOS / Linux
```
The first run downloads images and builds, so allow about 5 minutes. Later runs take under a minute.
Open the **Local:** URL that Vite prints. On a phone on the same Wi-Fi, open the **Network:** URL.
Ctrl+C stops everything.

| Option | What it does |
|---|---|
| `--user asha` | Act as another family member (default `demo-user`). Create a household as one user, then restart with `--user` and join with the invite code. |
| `--api-only` | Start the database and API, not the app |
| `--offline` | No Ollama: simple offline stand-ins for extraction (one entry per sentence) and `/ask` |
| `--stop` | Stop the database container. Your data is kept. |
| `--reset` | Delete all local data |

## What's real and what's a stand-in

- **Real:** households and invite codes, `/entries/text` → matching → review → confirm, the family ledger, merge, and `/ask`'s tools reading the real ledger. Data is saved in the Docker volume `shagun-dynamodb-data`.
- **Extraction** runs on **llama3.2:3b in Ollama** through Sneha's Strands client: about 15 s per envelope on a laptop CPU. A typed transcript with 8+ envelopes in one go can hit the 120 s limit, so add a few at a time. Live counting sends one envelope at a time.
- **`/ask`** ("kitna dena hai?") runs Ishita's Strands agent on the same Ollama model. If Ollama isn't reachable it answers 503.
- **Offline stand-in:** envelope photos only (`FAKE_PHOTO=1`; the button is hidden in Plan B).
- **Not available locally:** Cognito login (the app sends `X-User-Id` instead, `AUTH_MODE=dev`) and voice upload through Transcribe (use the browser's speech recognition → `/entries/text`).

## Good to know

- Each function's **first** call starts a container, which takes 5–15 s on a laptop. After that, calls take about 1 s. Click through every screen once before filming.
- The local timeouts are longer than in AWS (60 s, and 120 s for model calls), because cold starts are slow.
- **Memory:** Docker + database + one container per used function needs about 3 GB free. A local LLM in Ollama needs another 3–6 GB. On an 8 GB laptop, close other Docker projects and browser tabs.
- **Phone microphone:** browsers only allow speech recognition on `https://` or `localhost`. Over `http://<laptop-ip>` the phone's mic is blocked, so do live counting on the laptop.
- Ports 3000 and 8100 must be free.
- **Ollama:** the functions reach it at `http://host.docker.internal:11434` (`OLLAMA_HOST`, set by start-local). On Linux, start Ollama with `OLLAMA_HOST=0.0.0.0 ollama serve` so containers can reach it.

## How it works (for changes)

`backend/scripts/start_local.py`:
1. Starts DynamoDB Local on the Docker network `shagun-local` and creates the `shagun-local` table, with the same keys as `DataTable`.
2. Runs `sam build` into `.aws-sam/local-build`, with `Architecture` matched to your CPU, `FunctionTimeout=60` and `ModelTimeout=120`.
3. Writes `.aws-sam/local-env.json`, which sets `TABLE_NAME`, `DYNAMODB_ENDPOINT`, `AUTH_MODE=dev`, `MODEL_PROVIDER=ollama`, `OLLAMA_*` and `FAKE_*`. `sam local` only overrides variables that `template.yaml` declares, so new local switches go in its `Globals` first.
4. Runs `sam local start-api` on that network with dummy credentials, then `npm run dev -- --host` with `VITE_API_URL` and `VITE_DEV_USER_ID` set. These take priority over `frontend/.env.local`.
