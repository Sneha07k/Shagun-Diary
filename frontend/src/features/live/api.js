import { hasAmount } from "./splitEnvelopes";

// Same convention as src/api.js: set VITE_API_URL to use the real API,
// leave it unset to get mock sessions.
const BASE = import.meta.env.VITE_API_URL;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function postEntriesText(text) {
  if (!BASE) {
    await wait(400);
    return mockSession(text);
  }
  const res = await fetch(BASE + "/entries/text", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("idToken")}`,
    },
    body: JSON.stringify({ text }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error || "Request failed");
  return body;
}

// Shaped like POST /entries/text (see backend/api-samples/). Amount = first number only.
function mockSession(text) {
  const number = text.match(/\d[\d,]*/);
  const amount = number && hasAmount(number[0]) ? Number(number[0].replace(/,/g, "")) : null;
  const words = text.replace(/\d[\d,]*/g, "").trim().split(/\s+/);
  return {
    session_id: `ses_mock_${Math.random().toString(16).slice(2, 10)}`,
    status: "ready",
    source: "text",
    transcript: text,
    entries: [{
      index: 0,
      mention: {
        raw_text: text, direction: "received", given_name: null,
        surname: words[0] || null, locality: null, relation: null, linked_person: null,
        amount, items: [], needs_review: amount === null,
      },
      decision: "new_family",
      candidates: [],
    }],
  };
}
