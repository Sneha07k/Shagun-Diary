# Shagun Diary — Team Module Plan

**Team:** Sneha (lead) · Samidha · Tanishka · Ishita
**Build:** Thu 17 Dec → Sun 20 Dec 2026 · **Internal deadline: Sun 20 Dec, 6 PM IST**

---

## 1. What we're building (full scope)

One product, one story: **"Counting night, solved."**

| Layer | Feature | Owner |
|---|---|---|
| Core | Voice → entries (Transcribe + Bedrock extraction) | Samidha (pipeline) + Sneha (extraction) |
| Core | "Which Sharma ji?" identity matching + evaluation | Sneha |
| Core | Review screen → confirm → family ledger | Tanishka (UI) + Samidha (API) |
| +1 | **Live counting mode**: entries appear while someone reads envelopes aloud | Ishita |
| +2 | **Shared family ledger**: several family members on one household account | Samidha (backend) + Tanishka (UI) |
| +3 | **"Kitna dena hai?" agent** (Strands Agents) | Ishita |
| +4 | **Envelope photo reading** (stretch) | Ishita |

**Rule:** the core must work end-to-end by **Fri night**. Layers are added in order. If time runs out, unfinished layers are dropped and we still have a working product.

---

## 2. Who owns what (this is how we avoid conflicts)

**Git conflicts happen when two people edit the same lines of the same file.** So every file has exactly **one owner**. You only edit files you own. If you need a change in someone else's file, message them.

### 👑 Sneha — Team lead · AI core (identity + extraction)
**Owns:**
```
backend/src/models.py            ← shared types (only Sneha edits)
backend/src/resolver/            ← normalise.py, score.py, decide.py
backend/src/extraction/          ← Bedrock prompt + extract_entries()
backend/tests/test_normalise.py, test_score.py, test_decide.py, test_extraction.py
eval/                            ← labelled dataset + run_eval.py
README.md                        ← final README
```
**Builds:**
- Name normalisation ✅ (done), candidate scoring with reasons, auto-link / ask / new decision, alias learning
- Bedrock extraction: transcript → list of `Mention`s (splits batches, Hinglish, amounts in words)
- Evaluation: 50+ labelled utterances, wrong-merge / duplicate / ask rates

**Provides to others (Python functions):**
```python
extract_entries(transcript: str) -> list[Mention]                  # used by Samidha
resolve(mention: Mention, families: list[Family]) -> MatchResult   # used by Samidha, Ishita
make_alias(mention: Mention) -> str                                # used by Samidha
```
**Lead duties:** reviews and merges every pull request, runs the daily sync, owns the submission (writeup + form).

---

### ☁️ Samidha — AWS infrastructure · pipeline · API · auth
**Owns:**
```
backend/template.yaml            ← SAM: all AWS resources (only Samidha edits)
backend/samconfig.toml           ← local only, gitignored
backend/src/handlers/            ← uploads, start_transcription, process_transcript,
                                   sessions, families, households
backend/src/storage/             ← DynamoDB helpers
backend/tests/test_handlers_*.py, test_storage.py
```
**Builds:**
- SAM template: API Gateway, Lambdas, S3, DynamoDB tables, EventBridge rule, IAM
- Event-driven pipeline: upload → S3 → Transcribe → EventBridge → `process_transcript` (calls Sneha's functions)
- REST API: `/uploads`, `/entries/text`, `/sessions/{id}`, `/sessions/{id}/confirm`, `/families`, `/families/{id}`, `/families/merge`
- **Cognito** login + **shared household** (layer +2): several users in one household, safe concurrent saves (DynamoDB conditional writes)
- Deploys the backend; AWS Budgets alert
- **AWS account admin:** gives each teammate access through **IAM Identity Center** (SSO login, no long-lived keys) with the permissions they need (Sneha: Bedrock · Ishita: Bedrock + Transcribe · Tanishka: Amplify), shares the access portal URL + regions, and removes access after judging

**Starts with:** stub versions of `extract_entries` / `resolve` that return fixed data, so she isn't blocked by Sneha.

---

### 📱 Tanishka — Frontend · design · hosting
**Owns:**
```
frontend/                        ← everything EXCEPT frontend/src/features/live/ and
                                   frontend/src/features/ask/ (Ishita's)
frontend/package.json            ← only Tanishka edits (others ask her to add packages)
```
**Builds:**
- React + Vite app, mobile-first, app-like design
- Screens: **Login → Record → Review → Ledger → Family detail**
- **Review screen** (most important screen in the demo): match reasons, "Rakesh Sharma (Rohini) or Sunil Sharma (Dwarka)?", new family, confirm all
- Shared household UI (layer +2): invite family members, see who added what
- **PWA** (installable on Android) + **Amplify Hosting** live URL
- App shell/navigation that Ishita's screens plug into

**Starts with:** mock JSON responses in `frontend/src/mocks/`, then switches to Samidha's real API once deployed.

---

### 🤖 Ishita — AI features: live counting · agent · photos
**Owns:**
```
backend/src/agent/               ← Strands agent + tools
backend/src/handlers/ask.py
backend/src/handlers/photo.py    ← stretch
backend/tests/test_agent.py
frontend/src/features/live/      ← live counting screen
frontend/src/features/ask/       ← ask screen
```
**Builds:**
- **Live counting mode (+1):** browser mic → Amazon Transcribe **streaming** → split into envelopes as they're spoken → each finished entry sent to `POST /entries/text` (reuses the main pipeline)
- **"Kitna dena hai?" agent (+3):** Strands Agents + Bedrock, tools `search_families`, `get_history`, `suggest_amount` (round to ₹1,100 / ₹2,100 / ₹5,100); answers with sources, says so if no history
- **Envelope photos (+4, stretch):** Textract or Bedrock vision → `Mention`

**Needs from others:** Samidha adds her Lambda + permissions to `template.yaml` (Ishita sends the details); Tanishka adds her screens to the app navigation.

---

### Files more than one person needs (conflict hotspots)

| File | Rule |
|---|---|
| `backend/template.yaml` | Only **Samidha** edits. Others send her what they need. |
| `backend/requirements.txt` | Add your package on **its own new line**, never reorder. Sneha resolves if it conflicts. |
| `frontend/package.json` | Only **Tanishka** runs `npm install <pkg>`. Others ask her. |
| `backend/src/models.py` | Only **Sneha** edits. Need a new field? Ask her. |
| `.gitignore` | Sneha only. |

---

## 3. How the pieces connect

```
Tanishka's app ──HTTP──► Samidha's API ──► Sneha: extract_entries() + resolve()
                                       ──► DynamoDB
Ishita's live screen ──Transcribe streaming──► text ──► POST /entries/text (Samidha)
Ishita's ask screen ──► POST /ask ──► Ishita's agent ──► Sneha: resolve() for lookups
```

---

## 4. Git workflow — branches + pull requests

**Yes: use branches, then merge through pull requests.** Nobody pushes straight to `main`.

### One-time setup
1. **Sneha** creates the GitHub repo (public), pushes the existing commits, and adds Samidha, Tanishka and Ishita as **collaborators** (Settings → Collaborators). This is simpler than forks.
2. **Sneha** turns on branch protection for `main` (Settings → Branches → Add rule → `main` → "Require a pull request before merging"). Now nobody can push to `main` by accident.
3. Everyone clones:
   ```
   git clone https://github.com/<sneha-username>/shagun-diary.git
   cd shagun-diary
   ```

### Every task (repeat many times a day)
```
git checkout main
git pull                                  # get everyone's latest work
git checkout -b samidha/upload-endpoint   # new branch: <your-name>/<task>
# ... write code, test it ...
git add <your files>
git commit -m "feat(api): presigned upload endpoint"
git push -u origin samidha/upload-endpoint
```
Then on GitHub: **Open pull request → Sneha reviews → Merge**. Delete the branch after merging.

### Rules that keep it smooth
- **One branch = one small task** (a few hours max). Small PRs merge easily; giant ones conflict.
- **Pull `main` at least every morning and before starting a new branch.**
- **Commit messages:** `type(area): what`
  - `feat(resolver): candidate scoring with reasons`
  - `fix(ui): review screen crash when no candidates`
  - `test(eval): add 20 labelled utterances`
  - `chore(infra): add DynamoDB tables`
- **Never commit:** AWS keys, `.env`, `node_modules/`, `.venv/` (already in `.gitignore`).
- **Before opening a PR,** bring in the latest main so conflicts show up on *your* laptop:
  ```
  git checkout main && git pull
  git checkout <your-branch> && git merge main
  ```

### If you do get a conflict
Git marks the file like this:
```
<<<<<<< HEAD
your version
=======
their version
>>>>>>> main
```
Keep the right lines, delete the markers, then `git add <file>` and `git commit`. If unsure, **stop and message Sneha**. Don't guess.

---

## 5. Day-by-day plan

### Thu 17 Dec (today): setup + first pieces
| Person | Tasks | Example commits |
|---|---|---|
| **Sneha** | Create repo, collaborators, branch protection · normaliser ✅ · `score.py` | `feat(resolver): name normalisation…`, `feat(resolver): candidate scoring with reasons` |
| **Samidha** | Install AWS CLI + SAM CLI · AWS account + **Bedrock model access request** · **Identity Center access for the team** · SAM hello-world deployed · DynamoDB tables | `chore(infra): SAM template with hello API`, `feat(infra): DynamoDB tables` |
| **Tanishka** | Vite + React scaffold · routing + mobile layout · mock data · Record screen UI | `chore(ui): scaffold Vite React app`, `feat(ui): record screen layout` |
| **Ishita** | Test Transcribe on 3 real Hinglish voice notes (console) · Strands Agents hello-world locally | `spike(agent): Strands agent hello world`, `docs(agent): Transcribe Hinglish test results` |

**Evening sync (15 min):** Does Transcribe understand Hinglish? Is Bedrock access approved? Any blockers?

### Fri 18 Dec: core pipeline
| Person | Tasks |
|---|---|
| **Sneha** | `decide.py` + alias learning · Bedrock extraction · eval set v1 (20) + `run_eval.py` |
| **Samidha** | Upload → S3 → Transcribe → EventBridge → `process_transcript` · sessions + confirm + families endpoints · swap stubs for Sneha's real functions · deploy |
| **Tanishka** | Review screen (with match reasons + ask-user choice) · Ledger + Family screens |
| **Ishita** | Agent tools + `/ask` handler · start live counting (Transcribe streaming in browser) |

**🎯 Fri night milestone: record a voice note on a phone → review → confirm → see it in the ledger. Real, deployed.**

### Sat 19 Dec: layers + polish
| Person | Tasks |
|---|---|
| **Sneha** | Eval set v2 (50+), tune thresholds · merge PRs · integration testing · README draft |
| **Samidha** | Cognito login · shared household backend · `/families/merge` · fix pipeline bugs |
| **Tanishka** | Connect all screens to real API · login + household UI · PWA · Amplify Hosting |
| **Ishita** | Live counting screen working end-to-end · Ask screen · (stretch) envelope photos |

**🧊 Feature freeze: Sat 11 PM.** After this, only bug fixes.

### Sun 20 Dec: test, video, submit
| Person | Tasks |
|---|---|
| **Everyone** | Morning: full run-through with a real family member · bug fixes |
| **Sneha** | Final README + eval results · writeup · **submits form by 6 PM** |
| **Samidha** | Architecture diagram for README + video |
| **Tanishka** | Records the screen demo on phone · edits the video |
| **Ishita** | Video script + voiceover · checks every link works |

---

## 6. Daily routine
- **10 AM:** 10-minute call: what I did, what I'm doing, what's blocking me.
- **Through the day:** small PRs; Sneha merges within an hour.
- **9 PM:** 15-minute sync + check the day's milestone.
- Everyone keeps their own folder's `README.md` updated (what it does, how to run it).

## 7. Before submitting (checklist)
- [ ] All 4 members completed student verification on AWS Builder Center
- [ ] Repo is **public**, README has live link + architecture + eval results
- [ ] Video < 3 min, shows who it's for, the demo, and **where AWS fits**
- [ ] No secrets in the repo history
- [ ] Team members finalised (can't change after submitting)

---

## 8. Plan B: AWS open-source, run locally

**Trigger:** if AWS console access still isn't working at **Thu 17 Dec, 9 PM**, we switch to this plan. If access is fixed later, we switch pieces back to the cloud one at a time. The code is built so each part can be swapped.

**Eligibility:** the rules say using AWS open-source tools *or* AWS services is mandatory, and local and deployed projects are scored "with the same care". Strands Agents, SAM CLI and Finch are on the hackathon's list of allowed tools; DynamoDB Local is AWS's own downloadable DynamoDB. (We've asked the organisers on Discord to confirm.)

### What changes

| Part | Cloud plan | Plan B |
|---|---|---|
| LLM (extraction + agent) | Bedrock | **Strands Agents** with a local model through **Ollama** (switching back to Bedrock = change the Strands model provider) |
| API + Lambdas | API Gateway + Lambda | Same `template.yaml`, run with **SAM CLI** (`sam local start-api`) |
| Containers for SAM / DynamoDB Local | — | **Finch** (AWS open-source) or Docker Desktop |
| Storage | DynamoDB + S3 | **DynamoDB Local** (AWS's downloadable DynamoDB); no S3 needed without audio uploads |
| Speech-to-text | Transcribe | Browser speech recognition (Web Speech API, `hi-IN` / `en-IN`) → text → `POST /entries/text` |
| Pipeline | S3 → Transcribe → EventBridge → Lambda | Synchronous: text → extract → resolve → save (simpler) |
| Login | Cognito | Dropped; simple household picker |
| Hosting | Amplify | Run locally; demo filmed on laptop + phone on same Wi-Fi |
| Envelope photos (stretch) | Bedrock vision | Dropped |

**Unchanged:** resolver, evaluation, amount parser, output validation, all frontend screens, the review flow, the agent's tools.

### What each person does differently

**Sneha**
- Add a **Strands-based model client** for extraction (Ollama now, Bedrock later) behind the existing `ModelClient` interface
- **First:** test the local model on Hinglish transcripts and pick the model. If quality is poor, keep the amount cross-check and lean on the review screen
- Eval, integration and PR merges as before

**Samidha**
- Install **Finch** (or Docker Desktop) + **SAM CLI** + **DynamoDB Local** (done: `samidha/start-local`, `start-local.ps1`)
- Same `template.yaml` and handlers; run with `sam local start-api` against DynamoDB Local
- Replace the Transcribe/EventBridge chain with the synchronous `/entries/text` pipeline
- A single start script (`start-local`) that brings everything up, so anyone on the team can run the app
- Keep pushing on the AWS access issue (Support + Discord); keep `sam deploy` working for when it's fixed

**Tanishka**
- No change to screens. API base URL comes from config (local now, cloud later)
- Login → simple household picker. PWA still works locally

**Ishita**
- Live counting with the browser's **Web Speech API** (continuous recognition, Chrome) instead of Transcribe streaming
- Strands agent with the **Ollama** provider. Same tools
- Envelope photos dropped

### Setup tonight (everyone, whatever happens)
- Install **Ollama** and pull the chosen model (Sneha confirms which, after the Hinglish test)
- Samidha + whoever runs the backend: Finch or Docker Desktop (needs WSL2 on Windows, so allow time)
- Check laptop RAM: about 8 GB free for a 7–8B model; otherwise use a smaller 3–4B model

### Video and writeup
The architecture slide names each AWS open-source tool and its job: **Strands Agents** runs extraction and the agent, **SAM CLI** runs the API and Lambda functions, **DynamoDB Local** stores the ledger, **Finch** runs the containers. Say plainly why: "built to deploy on AWS; run locally with AWS's open-source tools."
