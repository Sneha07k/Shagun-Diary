# Shagun Diary 🎁

**Speak your shagun envelopes. Shagun Diary works out *which Sharma ji is which*, and tells you *what to give back*.**

Built for **Winter Hacks 2026** (WeMakeDevs × AWS) on **AWS's open-source tools**: Strands Agents, AWS SAM CLI, Amazon DynamoDB Local.

> 🎬 **Demo video:** [https://youtu.be/mSYnum4pzIM] · 📊 **Evaluation:** [eval/README.md](eval/README.md) · ▶️ **Run it:** [backend/RUN_LOCAL.md](backend/RUN_LOCAL.md)

---

## The moment

Winter is India's wedding season. The night after hosting a wedding, a family sits on the floor with a pile of **shagun envelopes**. One person reads out *"Sharma ji Rohini wale, ikkis sau"* and someone writes it into a notebook, envelope after envelope, often for hours.

That notebook matters for years. Before every wedding they attend, the family asks: ***"Inke yahan kitna dena hai?"*** ("How much do we give here?") The answer depends on what that family gave them. Giving too little, or forgetting someone, causes real embarrassment.

**Who it's for:** whoever keeps the family's *lena-dena* (gift-exchange) record, usually a parent, on counting night and before every wedding they attend.

**Why existing apps don't solve it:** the shagun apps we found are manual diaries. You type every name and amount, nothing stops the same family being written down five different ways, and you search by hand.

## What it does

| | |
|---|---|
| 🎙️ **Live counting** | Read envelopes aloud in Hindi, English or Hinglish. Each one becomes an entry as you speak. Say *"agla"* to move to the next |
| 🧠 **Understands how families talk** | *"Sharma ji Rohini wale ikkis sau aur mithai"* → surname Sharma, from Rohini, ₹2,100, plus sweets. Handles *"dhai hazaar"*, *"Pinky ke sasural wale"* and Devanagari |
| 🔍 **"Which Sharma ji?"** | Matches each envelope to the right family, and **asks you when it isn't sure** instead of guessing |
| ✅ **Review before saving** | Confident matches are already selected. When it isn't sure, it lists the likely families with its reasons (*"same surname, same locality (rohini)"*) and you pick one. Fix an amount or choose another family |
| 📒 **Family ledger** | Every family's history of gifts received and given, shared by the whole household |
| 💬 **"Kitna dena hai?"** | Ask in plain Hinglish, and get a suggested amount from your ledger, with the past entries it's based on |
| 📅 **Occasions** | A calendar of upcoming functions, with reminders on the home screen and an `.ics` file to add them to your phone's calendar |
| 📱 **Installable** | Mobile-first web app (PWA) with an on-screen Hindi keyboard |

## Where AWS fits

| AWS tool | What it does here |
|---|---|
| **Strands Agents** (AWS open source) | Runs the AI through structured output (the JSON shape is enforced while the model generates): turns each spoken envelope into fields, and reads who a "kitna dena hai?" question is about. The amount in an answer always comes from a ledger lookup in our code, never from the model. (We tried a tool-calling Strands agent first; with a 3B model it invented amounts, so we dropped it. See [backend/src/agent/eval](backend/src/agent/eval/README.md).) |
| **AWS SAM CLI** | Defines the whole backend (API routes, Lambda functions, table) in one [`template.yaml`](backend/template.yaml), and runs it locally with `sam local start-api` |
| **Amazon DynamoDB Local** | Stores households, families, aliases, sessions and entries, with the same table design as DynamoDB in AWS |
| **AWS Lambda** (Python 3.13) | Each API route is a Lambda handler, run in Lambda containers by SAM |

**Built for the AWS cloud; running locally.** The same template deploys to AWS (API Gateway, Lambda, DynamoDB, Cognito) with `sam deploy`, and the model switches from the local one to **Amazon Bedrock** by setting the template's `BedrockModelId` parameter. During the hackathon, our new AWS account couldn't open any console service (every page redirected back to the account's Projects page), so we built and ran everything on AWS's open-source tools instead, as the rules allow.

```mermaid
flowchart LR
    A["📱 App (React PWA)<br/>browser speech recognition"] -->|HTTP| B["AWS SAM CLI<br/>sam local start-api"]
    B --> C["Lambda handlers<br/>(Python)"]
    C --> D["Extraction<br/>Strands Agents → local LLM<br/>+ rule-based checks"]
    C --> E["Resolver<br/>'which Sharma ji?'"]
    C --> F[("Amazon DynamoDB Local")]
    C --> G["'Kitna dena hai?'<br/>Strands Agents reads the question<br/>+ ledger lookup"]
    D -.->|"BedrockModelId"| H["Amazon Bedrock<br/>(cloud)"]
```

## The hard part: "which Sharma ji?"

People don't say full names. They say *"Sharma ji Rohini wale"*, *"Rakesh uncle"*, *"Pinky ke sasural wale"*, *"शर्मा जी"*. The same family appears under many descriptions over the years, and two **different** families can both be "Sharma ji".

1. **The LLM only reads the speech.** It extracts fields and never decides who the person is, because it could invent a confident match nobody can check.
2. **We don't trust its output blindly.** Rules fix what small models get wrong (honorifics stored as names, *"mama"* as a surname), and our own Hindi amount parser cross-checks every number.
3. **Matching is deterministic and explainable.** Names are normalised the way Hindi is *pronounced*, not just spelled: *Sharmaa*, *Sarma* and *शर्मा* become the same key, and छाबड़ा is read as "Chhabra", not "Chhabara". Every family is scored on surname, first name, place, relation and how it was described before. **Contradictions count against a match; a missing detail is neutral.**
4. **A wrong merge is worse than a duplicate.** It links automatically only when the match is strong *and* clearly ahead of the next one. Otherwise it **asks**, and every answer teaches it: the next *"Sharma ji Rohini wale"* links by itself.

## Results

Measured, not claimed. The method and every mistake are in [eval/README.md](eval/README.md).

| | Result |
|---|---|
| **Resolver:** wrong merges (linked to the wrong family) | **0%** (40 utterances) |
| **Resolver:** duplicates (new family when one existed) | **2.5%**, down from 22.5% after a fix the evaluation found |
| **Extraction** (llama3.2:3b, local CPU): names, places, relations | **83%** on 30 held-out utterances |
| **Extraction:** amounts | **100%** on 30 held-out utterances |
| **Real utterances from family:** main name or relation captured | **15/15** |
| **Real utterances:** amounts correct | **8/10** normal, **2/5** with self-corrections (*"ek sau ek nahi, gyarah sau"*) |
| **"Kitna dena hai?":** wrong advice (an amount not from the ledger) | **0%** (41 questions) |
| **"Kitna dena hai?":** right answer | **93%** (27/29 answerable questions) |

Rules were tuned on 10 synthetic utterances and the other 30 were held out. The "kitna dena hai?" questions were written by our team, not asked by real families. On 15 real utterances, which are longer and messier, the model once **invented an amount nobody said**. That's why every entry is confirmed on the review screen before it's saved.

## Run it

Everything runs on one laptop, with no AWS account needed. Full steps: **[backend/RUN_LOCAL.md](backend/RUN_LOCAL.md)**.

```
ollama pull llama3.2:3b        # the local model (about 2 GB)
.\start-local.ps1              # DynamoDB Local + sam local + the app (Windows)
./start-local.sh               # macOS / Linux
```

You need Docker Desktop (or Finch), AWS SAM CLI, Python 3.13, Node 20+ and [Ollama](https://ollama.com). Memory: Docker plus the API need about 3 GB free, and the model another 3–6 GB. On a laptop with 8 GB in total it runs out of memory, so use one with more, or `--offline` (simple stand-ins instead of the model).

Tests: `cd backend` then `.venv\Scripts\python -m pytest`.

## Repository

```
backend/
  template.yaml            SAM: API routes, Lambda functions, DynamoDB table
  src/extraction/          speech text → fields (Strands Agents, rules, Hindi amount parser)
  src/resolver/            "which Sharma ji?" (normalise, score, decide, learn)
  src/agent/               "kitna dena hai?" answers: question reading, ledger lookup, evaluation
  src/handlers/            Lambda handlers for every API route
  src/storage/             DynamoDB access
  scripts/start_local.py   one-command local run
frontend/                  React + Vite PWA (screens, live counting, ask)
eval/                      resolver and extraction evaluations
```

## Team

| | Built |
|---|---|
| **Sneha Kuriyal** (lead) | Identity resolver, extraction (Strands Agents), evaluations |
| **Samidha Joshi** | SAM template, API and Lambda handlers, DynamoDB storage, households, local run |
| **Tanishka Gupta** | App: all screens, review flow, household sharing, PWA |
| **Ishita Shinghari** | Live counting, envelope splitting, misheard-amount checks, Hindi keyboard, "kitna dena hai?" answers and their evaluation |

## Limitations and next steps

- **Real speech is harder.** People correct themselves (*"ek sau ek nahi, gyarah sau"*) and say two envelopes in one sentence; extraction handles these poorly so far. Next: parse amounts from the transcript when the model misses them, and handle "X nahi, Y" corrections.
- **A 3B model on CPU takes about 15 s per envelope.** Deployed on Bedrock this would be much faster. Live counting hides most of the wait by processing each envelope as soon as it's read.
- **Relation synonyms:** *"Pinky ki saas"* doesn't yet match a family recorded as *"Pinky ke sasural wale"*.
- **Cloud deployment** (`sam deploy` plus Bedrock and Cognito) is written but untested, because of the AWS account issue.
