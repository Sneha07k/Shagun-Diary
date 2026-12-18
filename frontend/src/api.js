import sessionReady from "./mocks/sessions-get-ready.json";
import familiesList from "./mocks/families-list.json";
import familyGet from "./mocks/families-get.json";
import confirmResult from "./mocks/sessions-confirm.json";
import me from "./mocks/me.json";
import meNoHousehold from "./mocks/me-no-household.json";
import householdCreated from "./mocks/households-create.json";
import householdJoined from "./mocks/households-join.json";
import entriesText from "./mocks/entries-text.json";
import eventsList from "./mocks/events-list.json";
import { currentUserId } from "./identity";

// Set VITE_API_URL in frontend/.env.local to use the real API.
// Leave it unset to use the mock files.
const BASE = import.meta.env.VITE_API_URL;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Local API (sam local, AUTH_MODE=dev): send the picked user id as X-User-Id.
// Otherwise send the Cognito ID token. Exported so the Ask and Live clients send the same headers.
export function authHeaders() {
  const headers = { "Content-Type": "application/json" };
  const userId = currentUserId();
  if (userId) headers["X-User-Id"] = userId;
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
// ---------------------------------------------------------------- calendar (/events)
// Mock mode keeps events in the browser, starting from backend/api-samples/events-list.json
// with its dates moved so they sit around today.
const MOCK_EVENTS_KEY = "mockEvents";
const SAMPLE_TODAY = "2026-12-18"; // the date the samples were generated for
const DAY = 86400000;
const isoDay = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const daysFromToday = (iso) => Math.round((new Date(iso + "T00:00:00") - new Date(isoDay(new Date()) + "T00:00:00")) / DAY);

function mockEvents() {
  const saved = localStorage.getItem(MOCK_EVENTS_KEY);
  if (saved) return JSON.parse(saved);
  const shift = daysFromToday(SAMPLE_TODAY) * -1;
  const seeded = eventsList.response.body.events.map((e) => ({
    ...e,
    date: isoDay(new Date(new Date(e.date + "T00:00:00").getTime() + shift * DAY)),
  }));
  localStorage.setItem(MOCK_EVENTS_KEY, JSON.stringify(seeded));
  return seeded;
}

// Same rules as backend/src/handlers/events.py, for mock mode only.
function decorate(e) {
  const days = daysFromToday(e.date);
  const remindDays = e.remind_days?.length ? e.remind_days : [7, 1];
  const status = e.given ? "given" : days === 0 ? "today" : days > 0 ? "upcoming" : "past";
  return { ...e, kind: e.kind || "other", remind_days: remindDays, days_until: days, status,
           remind: !e.given && days >= 0 && days <= Math.max(...remindDays) };
}

function saveMockEvents(events) {
  localStorage.setItem(MOCK_EVENTS_KEY, JSON.stringify(events));
}

export async function getEvents() {
  if (!BASE) {
    await wait(200);
    const events = mockEvents().map(decorate).sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")));
    return { events, reminders: events.filter((e) => e.remind) };
  }
  return request("/events");
}

export async function createEvent(fields) {
  if (!BASE) {
    await wait(250);
    const families = familiesList.response.body.families;
    const family = families.find((f) => f.family_id === fields.family_id);
    const event = { remind_days: [7, 1], ...fields, event_id: `evt_mock${Date.now()}`,
                    family: family ? { family_id: family.family_id, display_name: family.display_name,
                                       locality: family.locality } : null, suggestion: null };
    saveMockEvents([...mockEvents(), event]);
    return decorate(event);
  }
  return request("/events", { method: "POST", body: JSON.stringify(fields) });
}

export async function updateEvent(id, fields) {
  if (!BASE) {
    await wait(250);
    const events = mockEvents().map((e) => (e.event_id === id ? { ...e, ...fields } : e));
    saveMockEvents(events);
    return decorate(events.find((e) => e.event_id === id));
  }
  return request(`/events/${id}`, { method: "PUT", body: JSON.stringify(fields) });
}

export async function deleteEvent(id) {
  if (!BASE) {
    await wait(200);
    saveMockEvents(mockEvents().filter((e) => e.event_id !== id));
    return { deleted: id };
  }
  return request(`/events/${id}`, { method: "DELETE" });
}

// Records the shagun we gave at this event as a "given" entry in the family's ledger.
export async function markEventGiven(id, amount, items = []) {
  if (!BASE) {
    await wait(300);
    const given = { amount, at: new Date().toISOString() };
    const events = mockEvents().map((e) => (e.event_id === id ? { ...e, given } : e));
    saveMockEvents(events);
    return { event: decorate(events.find((e) => e.event_id === id)) };
  }
  return request(`/events/${id}/given`, { method: "POST", body: JSON.stringify({ amount, items }) });
}

// Downloads an .ics file; opening it adds the event, with its reminders, to the phone's calendar.
export async function downloadEventCalendar(id) {
  if (!BASE) throw new Error("Calendar files need the real API (start-local).");
  const res = await fetch(`${BASE}/events/${id}/ics`, { headers: authHeaders() });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || "Could not make the calendar file");
  }
  const url = URL.createObjectURL(await res.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = `shagun-${id}.ics`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
