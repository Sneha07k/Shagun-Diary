// Run: node --test "src/features/**/*.test.js"
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkAmount, findMisheard, withAmount } from "./amountCheck.js";

test("glued thousand + hundred is flagged with the likely amount", () => {
  assert.deepEqual(checkAmount(50100), { suggestion: 5100 }); // heard in the Hinglish speech test
  assert.deepEqual(checkAmount(20100), { suggestion: 2100 });
  assert.deepEqual(checkAmount(10100), { suggestion: 1100 });
});

test("other odd amounts above ₹10,000 are flagged without a guess", () => {
  assert.deepEqual(checkAmount(25100), { suggestion: null });
});

test("usual shagun amounts pass", () => {
  for (const amount of [101, 501, 1100, 2100, 5100, 11000, 21000, 51000, 100000]) {
    assert.equal(checkAmount(amount), null, String(amount));
  }
  assert.equal(checkAmount(null), null);
});

test("finds a misheard amount in what was said, and swaps in the fix", () => {
  const said = "सुनीता बुआ 50100";
  const misheard = findMisheard(said);
  assert.deepEqual(misheard, { heard: 50100, token: "50100", suggestion: 5100 });
  assert.equal(withAmount(said, misheard.token, misheard.suggestion), "सुनीता बुआ 5100");
  assert.deepEqual(findMisheard("Sunita bua 50,100").heard, 50100);
});

test("nothing to ask about for normal envelopes", () => {
  assert.equal(findMisheard("Sharma ji Rohini wale 2100 aur mithai"), null);
  assert.equal(findMisheard("Mama ji 11000"), null);
  assert.equal(findMisheard("Mehta ji sirf mithai"), null);
});
