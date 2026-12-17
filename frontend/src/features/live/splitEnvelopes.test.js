// Run: node --test "src/features/**/*.test.js"   (Node's built-in runner, no packages needed)
import { test } from "node:test";
import assert from "node:assert/strict";
import { addPhrase, flush, hasAmount } from "./splitEnvelopes.js";

function speak(...phrases) {
  let pending = "";
  const done = [];
  for (const phrase of phrases) {
    const step = addPhrase(pending, phrase);
    pending = step.pending;
    done.push(...step.done);
  }
  return { pending, done };
}

test("amounts in digits, words and Devanagari", () => {
  assert.ok(hasAmount("Sunita bua 5100"));
  assert.ok(hasAmount("Sunita bua 5,100"));
  assert.ok(hasAmount("ikkis sau"));
  assert.ok(hasAmount("paanch hazaar ek sau"));
  assert.ok(hasAmount("शर्मा जी इक्कीस सौ"));
  assert.ok(!hasAmount("Sharma ji Rohini wale"));
  assert.ok(!hasAmount("Sharma ji ke 2 bete")); // a small number is not an amount
});

test("an envelope finishes when the next one starts", () => {
  const { pending, done } = speak("Sharma ji Rohini wale ikkis sau", "Sunita bua 5100");
  assert.deepEqual(done, ["Sharma ji Rohini wale ikkis sau"]);
  assert.equal(pending, "Sunita bua 5100");
});

test("name and amount said in separate phrases stay together", () => {
  const { pending, done } = speak("Sharma ji Rohini wale", "ikkis sau");
  assert.deepEqual(done, []);
  assert.equal(pending, "Sharma ji Rohini wale ikkis sau");
});

test("'aur mithai' after the amount belongs to the same envelope", () => {
  const { pending, done } = speak("Sharma ji ikkis sau", "aur mithai ka dabba", "Gupta uncle 1100");
  assert.deepEqual(done, ["Sharma ji ikkis sau aur mithai ka dabba"]);
  assert.equal(pending, "Gupta uncle 1100");
});

test("saying 'next' finishes the envelope, even without an amount", () => {
  const { pending, done } = speak("Mehta ji sirf mithai", "agla", "Sunita bua 5100");
  assert.deepEqual(done, ["Mehta ji sirf mithai"]);
  assert.equal(pending, "Sunita bua 5100");
});

test("flush sends whatever is left, and nothing when empty", () => {
  assert.deepEqual(flush("Sunita bua 5100 "), { pending: "", done: ["Sunita bua 5100"] });
  assert.deepEqual(flush(""), { pending: "", done: [] });
});

test("'agla' inside one long phrase still splits (Chrome often sends it that way)", () => {
  // Heard in the Hinglish speech test, Hindi mode
  const { pending, done } = speak("सुनीता बुआ 5100 अगला गुप्तांगल द्वारका से 1100");
  assert.deepEqual(done, ["सुनीता बुआ 5100"]);
  assert.equal(pending, "गुप्तांगल द्वारका से 1100");
});

test("'next' / 'agla' mid-phrase works in Latin script and repeatedly", () => {
  const { pending, done } = speak("Mehta ji sirf mithai agla Sunita bua 5100 next Gupta uncle 1100");
  assert.deepEqual(done, ["Mehta ji sirf mithai", "Sunita bua 5100"]);
  assert.equal(pending, "Gupta uncle 1100");
});

test("words that only contain 'agla' don't split", () => {
  const { done } = speak("Aglawal ji 2100");
  assert.deepEqual(done, []);
});

// English (India) mode: what Chrome writes for "Sharma ji from Rohini gave 2100 and a sweet box,
// then Sunita auntie gave 5100, next Gupta uncle gave 1100"
const SHARMA = "Sharma ji from Rohini gave 2100 and a sweet box";

test("English: one long phrase, split at 'then' and 'next'", () => {
  const { pending, done } = speak(`${SHARMA} then Sunita auntie gave 5100 next Gupta uncle gave 1100`);
  assert.deepEqual(done, [SHARMA, "Sunita auntie gave 5100"]);
  assert.equal(pending, "Gupta uncle gave 1100");
});

test("English: Chrome's full stops split envelopes", () => {
  const { pending, done } = speak(`${SHARMA}. Then Sunita auntie gave ₹5,100. Next, Gupta uncle gave 1100.`);
  assert.deepEqual(done, [`${SHARMA}.`, "Sunita auntie gave ₹5,100."]);
  assert.equal(pending, "Gupta uncle gave 1100.");
});

test("English: 'with a sweet box' after a pause stays with its envelope", () => {
  const { pending, done } = speak("Sharma ji from Rohini gave 2100", "with a sweet box", "Sunita auntie gave 5100");
  assert.deepEqual(done, ["Sharma ji from Rohini gave 2100 with a sweet box"]);
  assert.equal(pending, "Sunita auntie gave 5100");
});

test("'then' / a full stop before any amount doesn't split", () => {
  assert.deepEqual(speak("Sharma ji then gave 2100").done, []);
  assert.deepEqual(speak("Dr. Mehta gave 1100").done, []);
  assert.deepEqual(speak("Sharma ji 2100 phir Sunita bua 5100").done, ["Sharma ji 2100"]);
});

test("English: amounts in words still split", () => {
  const { pending, done } = speak("Sunita auntie gave five thousand one hundred next Gupta uncle gave eleven hundred");
  assert.deepEqual(done, ["Sunita auntie gave five thousand one hundred"]);
  assert.equal(pending, "Gupta uncle gave eleven hundred");
});
