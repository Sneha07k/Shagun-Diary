# Speech recognition on Hinglish: test results (owner: Ishita)

**Question for the team:** can the browser's speech recognition turn spoken shagun envelopes
into text that `extract_entries()` can use, and should live counting use Hindi or English (India)?

(Planned as an Amazon Transcribe test, but Transcribe needs the AWS paid plan, so live mode
uses Chrome's built-in speech recognition instead.)

## Method

- `npm run dev`, open http://localhost:5173/src/features/live/preview.html in **Chrome**.
- Read each clip with the language set to **Hindi**, then again with **English (India)**.
- Copy the text from "What the browser heard" (bottom of the screen) and the entries that appeared.
- Device / browser: `<laptop or phone, Chrome version>` · Date: `<date>` · Speaker: `<who>`

## Clips

| # | What was said (ground truth) |
|---|---|
| 1 | Sharma ji Rohini wale, ikkis sau aur ek mithai ka dabba. |
| 2 | Sunita bua, paanch hazaar ek sau. *(pause)* Gupta uncle Dwarka se, eleven hundred. |
| 3 | `<a real envelope from your family, said naturally>` |

## Results

Paste the text exactly as heard. ✅ / ❌ = did it get that part right?

| # | Language | What the browser heard | Names | Locality | Amount | Envelopes split right? | Script (Latin / Devanagari) |
|---|---|---|---|---|---|---|---|
| 1 | Hindi | | | | | | |
| 1 | English (India) | | | | | | |
| 2 | Hindi | | | | | | |
| 2 | English (India) | | | | | | |
| 3 | Hindi | | | | | | |
| 3 | English (India) | | | | | | |

## Findings

- Which language got more names / amounts right:
- Amounts in words ("ikkis sau") vs digits: came back as
- Devanagari output? (The normaliser handles Devanagari; check with Sneha that extraction does too.)
- Did the pause between clip 2's envelopes split them into two?

## Decision

Live counting defaults to: `<Hindi / English (India)>` because ...
