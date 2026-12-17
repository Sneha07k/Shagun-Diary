# Shagun Diary: frontend (owner: Tanishka)

Mobile-first React app (Vite). Type or speak what was read out on counting night, review who each envelope is from, confirm, and keep one shared family ledger.

## Run it

```
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. With no settings the app runs on **mock data** (sample responses from `backend/api-samples`), so it works without a backend.

## Use the real API

Create `frontend/.env.local` (never commit it):

```
VITE_API_URL=https://<your-api-id>.execute-api.<region>.amazonaws.com/<stage>
```

Restart `npm run dev`. All network calls live in `src/api.js`; the screens only call its functions.

## Screens

| Path | Screen |
|---|---|
| `/household` | Create a family ledger (shows an invite code) or join one with a code |
| `/` | Record: type or paste entries |
| `/live` | Live counting (Ishita): speak while envelopes are read |
| `/ask` | "Kitna dena hai?" (Ishita) |
| `/review/:sessionId` | Review: confirm who each envelope is from, fix amount or direction |
| `/ledger` | All families with totals |
| `/families/:id` | One family's history |

Users without a household are sent to `/household` (`components/RequireHousehold.jsx`).

## Folders

```
src/api.js            API client (mock data until VITE_API_URL is set)
src/mocks/            sample API responses
src/screens/          one file per screen
src/components/       Layout, EntryCard, RequireHousehold
src/features/live/    Ishita's live counting
src/features/ask/     Ishita's ask screen
public/               manifest, service worker, icons (installable app)
```

## Install on a phone (PWA)

The service worker only runs in a production build:

```
npm run build
npm run preview
```

Open the preview address on Android Chrome and choose "Install app". The API is never cached.

## Checks

```
npm run lint
npm run build
```