import mocks from "./mock-ask.json";

// Same convention as src/api.js: set VITE_API_URL to use the real API,
// leave it unset to get mock answers.
const BASE = import.meta.env.VITE_API_URL;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function ask(question) {
  if (!BASE) {
    await wait(600);
    return mockAnswer(question);
  }
  const res = await fetch(BASE + "/ask", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("idToken")}`,
    },
    body: JSON.stringify({ question }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error || "Request failed");
  return body;
}

function mockAnswer(question) {
  const q = question.toLowerCase();
  if (q.includes("rohini") || q.includes("rakesh")) return { ...mocks.answer, question };
  if (q.includes("sharma")) return { ...mocks.ask_which, question };
  return { ...mocks.not_found, question };
}
