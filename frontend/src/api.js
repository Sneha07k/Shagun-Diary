import sessionReady from "./mocks/sessions-get-ready.json";
import familiesList from "./mocks/families-list.json";
import familyGet from "./mocks/families-get.json";
import confirmResult from "./mocks/sessions-confirm.json";
import me from "./mocks/me.json";
import entriesText from "./mocks/entries-text.json";

// Set VITE_API_URL in frontend/.env.local to use the real API.
// Leave it unset to use the mock files.
const BASE = import.meta.env.VITE_API_URL;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function request(path, options = {}) {
  const res = await fetch(BASE + path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("idToken")}`,
    },
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error || "Request failed");
  return body;
}

export async function getMe() {
  if (!BASE) { await wait(200); return me.response.body; }
  return request("/me");
}

export async function getSession(id) {
  if (!BASE) { await wait(300); return sessionReady.response.body; }
  return request(`/sessions/${id}`);
}

export async function confirmSession(id, decisions) {
  if (!BASE) { await wait(300); return confirmResult.response.body; }
  return request(`/sessions/${id}/confirm`, {
    method: "POST",
    body: JSON.stringify({ decisions }),
  });
}

export async function getFamilies() {
  if (!BASE) { await wait(200); return familiesList.response.body.families; }
  return (await request("/families")).families;
}

export async function getFamily(id) {
  if (!BASE) { await wait(200); return familyGet.response.body; }
  return request(`/families/${id}`);
}

export async function createEntriesFromText(text) {
  if (!BASE) { await wait(600); return entriesText.response.body; }
  return request("/entries/text", {
    method: "POST",
    body: JSON.stringify({ text }),
  });
}