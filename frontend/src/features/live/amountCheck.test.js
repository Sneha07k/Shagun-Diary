// Run: node --test "src/features/**/*.test.js"
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkAmount, findMisheard, normaliseAmounts, withAmount } from "./amountCheck.js";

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
  assert.deepEqual(misheard, { heard: 50100, label: "50100", token: "50100", suggestion: 5100 });
  assert.equal(withAmount(said, misheard.token, misheard.suggestion), "सुनीता बुआ 5100");
  assert.deepEqual(findMisheard("Sunita bua 50,100").heard, 50100);
});

test("nothing to ask about for normal envelopes", () => {
  assert.equal(findMisheard("Sharma ji Rohini wale 2100 aur mithai"), null);
  assert.equal(findMisheard("Mama ji 11000"), null);
  assert.equal(findMisheard("Mehta ji sirf mithai"), null);
});

test("English mode: 'five thousand one hundred' heard as '5000 100' is caught too", () => {
  const said = "Sunita auntie gave 5000 100";
  const misheard = findMisheard(said);
  assert.deepEqual(misheard, { heard: null, label: "5000 100", token: "5000 100", suggestion: 5100 });
  assert.equal(withAmount(said, misheard.token, misheard.suggestion), "Sunita auntie gave 5100");
  assert.equal(findMisheard("Gupta uncle gave 2,000 100").suggestion, 2100);
});

test("English mode: normal amounts pass", () => {
  for (const said of ["Sharma ji from Rohini gave 2100 and a sweet box", "Sunita auntie gave ₹5,100",
    "Mama ji gave 11,000", "Gupta uncle gave eleven hundred"]) {
    assert.equal(findMisheard(said), null, said);
  }
});

test("English mode writes big amounts with spaces and 'lakh': turned into Indian digits", () => {
  // Heard in the English (India) speech test
  assert.equal(normaliseAmounts("Donald Trump from USA gave 51 000"), "Donald Trump from USA gave 51,000");
  assert.equal(normaliseAmounts("Donald Trump from USA gave 1 lakh 51 000"), "Donald Trump from USA gave 1,51,000");
  assert.equal(normaliseAmounts("Donald Trump from USA gave 1 lakh 11 000"), "Donald Trump from USA gave 1,11,000");
  assert.equal(normaliseAmounts("Mama ji gave 1 lakh"), "Mama ji gave 1,00,000");
  assert.equal(normaliseAmounts("Mama ji gave 2.5 lakh"), "Mama ji gave 2,50,000");
  assert.equal(normaliseAmounts("Mama ji gave 1 lakh 11 thousand"), "Mama ji gave 1,11,000");
  assert.equal(normaliseAmounts("मामा जी 1 लाख 51000"), "मामा जी 1,51,000");
});

test("normal text and misheard amounts are left for the check", () => {
  for (const said of ["Deepak Uncle gave 1100", "Sunita bua 5100", "Sharma ji 2100 aur mithai",
    "Sunita auntie gave 5000 100", "Sunita bua 50100"]) {
    assert.equal(normaliseAmounts(said), said, said);
  }
});

test("big real amounts don't trigger 'did you mean?'", () => {
  for (const said of ["gave 1 lakh 51 000", "gave 51 000", "gave 1 lakh 11 000"]) {
    assert.equal(findMisheard(normaliseAmounts(said)), null, said);
  }
});
