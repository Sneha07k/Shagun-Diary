# features/live — Live counting mode (owner: Ishita)

Someone reads envelopes aloud; each one appears as an entry while they talk.

```
browser mic → speech recognition (hi-IN / en-IN) → splitEnvelopes → POST /entries/text → entries + Review link
```

Speech uses the browser's built-in recognition (Chrome / Android Chrome), not Amazon
Transcribe: Transcribe needs the AWS paid plan. Other browsers get a type-it-in box instead.

| File | What |
|---|---|
| `LiveCounting.jsx` | The screen. |
| `splitEnvelopes.js` | When is an envelope finished? Once it has an amount and the next phrase starts something new (not "aur mithai"), after 2.5 s of silence, or when you say "agla" / "next" (anywhere, even mid-sentence: Chrome often hears several envelopes as one phrase). Within a phrase, a full stop or "then" / "phir" also starts a new envelope once the current one has an amount; "and" / "aur" / "with" continue it. Works for Hindi and English (India) mode. |
| `amountCheck.js` | Amounts speech recognition probably misheard: "paanch hazaar ek sau" sometimes comes back as 50100 (Hindi) or "5000 100" (English). Also turns English mode's "51 000" and "1 lakh 51 000" into "51,000" and "1,51,000" before sending. Such an envelope is held with "Did you mean ₹5,100?" and buttons [₹5,100] [Keep ₹50,100] [Edit]; nothing is sent until you choose. Amounts the server read (photos) get a warning instead. |
| `HindiKeyboard.jsx` | On-screen Hindi keyboard (the अ button next to the type box): quick words (जी, बुआ, मौसी, मामा…), vowels, vowel signs, consonants and 0–9. Hides the phone's own keyboard while open. Shared: Ask uses it too, and any screen can (`<HindiKeyboard value onChange onDone doneLabel />`, styles in `hindiKeyboard.css`). |
| `useSpeech.js` | Speech recognition hook; restarts after Chrome's silence timeout. |
| `api.js` | `POST /entries/text` and `POST /photo`. Without `VITE_API_URL` it returns mock sessions. |
| `photo.js` | 📷 button (hidden unless `VITE_PHOTOS=1`; Plan B has no photo reader): shrinks the photo to ≤1600 px JPEG in the browser, then `POST /photo`. The card shows what was read. |
| `preview.html` | Dev-only page with the live and ask screens, until they are in the app's navigation. |

## Try it

```
cd frontend
npm ci
npm run dev
```
Open http://localhost:5173/src/features/live/preview.html in Chrome.

Tests: `node --test "src/features/**/*.test.js"` (Node's built-in runner, no packages).

## For Tanishka (app navigation)

```jsx
import LiveCounting from "./features/live/LiveCounting";
import Ask from "./features/ask/Ask";
<Route path="/live" element={<LiveCounting />} />
<Route path="/ask" element={<Ask />} />
// bottom nav: <NavLink to="/live">Live</NavLink> <NavLink to="/ask">Ask</NavLink>
```

Each finished envelope becomes its own review session (`/review/:sessionId`).
