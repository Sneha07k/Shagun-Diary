PS C:\Users\ishita shinghari\OneDrive\Desktop\AWS-Project\Shagun-Diary> git checkout main
Deletion of directory 'frontend/public/icons' failed. Should I try again? (y/n) # Speech recognition on Hinglish: test results (owner: Ishita)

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

## Findings so far (17 Dec, Chrome on laptop, Ishita)

Observed, not yet a full table:

| What was said | Hindi mode heard | English (India) mode heard |
|---|---|---|
| Sharma ji Rohini wale, ikkis sau aur ek mithai ka dabba | शर्मा जी रोहिणी वाले 2100 और एक मिठाई का डब्बा ✅ | — |
| Sunita bua paanch hazaar ek sau … Gupta uncle Dwarka se eleven hundred | सुनीता बुआ **50100** … 1100 (once); 5100 on other tries · "Gupta uncle" → गुप्तांगल | — |
| Sharma ji from Rohini gave 2100 with a sweet box | — | "From rohini gave 2100 with a sweet box" (**name lost at the start**) |
| Sunita auntie gave 1100 | — | "Sunita **anti** gave 1100" |
| Mama ji from Chandigarh gave 1 lakh 51 thousand | — | "**Mavaji** from Chandigarh gave 1,51,000" ✅ amount |
| Kamla mausi gave 21 thousand | — | "From **Lily** gave **11,000**" (name and amount wrong) |
| (various) | — | "51 000", "1 lakh 51 000" (spaces / lakh in digits) |

- **Names:** Hindi mode got Indian names and relations right far more often. English mode mishears
  them (anti, Mavaji, Lily) and sometimes drops the first words.
- **Amounts:** both mostly right, but both made errors: Hindi 5100 → 50100 (caught by the
  "did you mean?" check), English 21,000 → 11,000 (looks normal, so only Review catches it).
- **Splitting:** Chrome often hears several envelopes as one phrase; saying "agla" / "next" splits them.
- **App changes made from these results:** split on "agla" mid-sentence; ask before sending
  50100 / "5000 100"; read "1 lakh 51 000"; English full stops and "then"; "Listening, speak now"
  indicator so the first words aren't lost.

## Findings

- Which language got more names / amounts right:
- Amounts in words ("ikkis sau") vs digits: came back as
- Devanagari output? (The normaliser handles Devanagari; check with Sneha that extraction does too.)
- Did the pause between clip 2's envelopes split them into two?

## Decision

Live counting defaults to: **Hindi** (proposed), because it heard Indian names and relations far better (see above). English (India) stays as an option.
