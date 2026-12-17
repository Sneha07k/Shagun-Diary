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
