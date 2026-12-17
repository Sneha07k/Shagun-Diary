# features/ask — "Kitna dena hai?" screen (owner: Ishita)

Ask how much shagun to give a family. Shows the amount, the reason, and the past
entries it was based on. If the name is ambiguous ("Sharma ji"), the families are
offered as buttons to ask again.

| File | What |
|---|---|
| `Ask.jsx` | The screen. The अ button opens the on-screen Hindi keyboard (`../live/HindiKeyboard.jsx`). |
| `api.js` | `POST /ask`. Without `VITE_API_URL` it answers from `mock-ask.json`. |
| `mock-ask.json` | Real responses from the backend's offline agent (`backend/src/agent`). |

Preview: see `../live/README.md`.
