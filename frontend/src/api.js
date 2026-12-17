import sessionReady from "./mocks/sessions-get-ready.json";
import familiesList from "./mocks/families-list.json";
import familyGet from "./mocks/families-get.json";
import confirmResult from "./mocks/sessions-confirm.json";
import me from "./mocks/me.json";
import meNoHousehold from "./mocks/me-no-household.json";
import householdCreated from "./mocks/households-create.json";
import householdJoined from "./mocks/households-join.json";
import entriesText from "./mocks/entries-text.json";

// Set VITE_API_URL in frontend/.env.local to use the real API.
// Leave it unset to use the mock files.
const BASE = import.meta.env.VITE_API_URL;
// Local API only (sam local with AUTH_MODE=dev): send this user id instead of a token.
const DEV_USER = import.meta.env.VITE_DEV_USER_ID;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function authHeaders() {
  const headers = { "Content-Type": "application/json" };
  if (DEV_USER) headers["X-User-Id"] = DEV_USER;
  else headers.Authorization = `Bearer ${localStorage.getItem("idToken")}`;
  return headers;
}

async function request(path, options = {}) {
  const res = await fetch(BASE + path, {
    ...options,
    headers: authHeaders(),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(body.error || "Request failed");
    err.status = res.status; // 401 = not signed in, 403 = no household yet
    throw err;
  }
  return body;
}

// In mock mode the household is remembered in the browser, like the server would.
const MOCK_KEY = "mockHousehold";
const mockHousehold = () => JSON.parse(localStorage.getItem(MOCK_KEY) || "null");
const saveMockHousehold = (h) => localStorage.setItem(MOCK_KEY, JSON.stringify(h));

export async function getMe() {
  if (!BASE) {
    await wait(200);
    const household = mockHousehold();
    return household
      ? { ...me.response.body, household }
      : meNoHousehold.response.body;
  }
  return request("/me");
}

export async function createHousehold(name) {
  if (!BASE) {
    await wait(300);
    const household = { ...householdCreated.response.body, name };
    saveMockHousehold(household);
    return household;
  }
  return request("/households", {
    method: "POST",
    body: JSON.stringify({ name }),
  });
}

export async function joinHousehold(inviteCode) {
  if (!BASE) {
    await wait(300);
    if (inviteCode.length !== 6) throw new Error("Invite codes have 6 characters");
    const household = householdJoined.response.body;
    saveMockHousehold(household);
    return household;
  }
  return request("/households/join", {
    method: "POST",
    body: JSON.stringify({ invite_code: inviteCode }),
  });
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