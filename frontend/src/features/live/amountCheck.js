// Catch amounts that speech recognition probably misheard.
//
// "paanch hazaar ek sau" (5,100) is sometimes heard as 50100: the thousand and
// the hundred get glued together. Above ₹10,000 shagun is almost always a round
// thousand (11,000 / 21,000 / 51,000), so anything else is worth a second look.
// We only warn: someone may really have given ₹50,100. The Review screen fixes it.

const GLUED = /^(\d)0(\d)00$/; // 50100 -> 5,100 · 20100 -> 2,100 · 10100 -> 1,100

export function checkAmount(amount) {
  if (!amount || amount < 10000 || amount % 1000 === 0) return null;
  const glued = String(amount).match(GLUED);
  return { suggestion: glued ? Number(glued[1]) * 1000 + Number(glued[2]) * 100 : null };
}

const NUMBER = /\d{1,3}(?:,\d{2,3})+|\d+/g;
// English mode can split instead of glue: "five thousand one hundred" -> "5000 100".
const SPLIT = /(?<![\d,])(\d{1,2}),?000\s+(\d)00(?![\d,])/;

// The first number in an envelope's text that looks misheard, before it is sent.
// `heard` is null when what was heard isn't one number ("5000 100"); `label` is what to show.
export function findMisheard(text) {
  const split = text.match(SPLIT);
  if (split) {
    const suggestion = Number(split[1]) * 1000 + Number(split[2]) * 100;
    return { heard: null, label: split[0], token: split[0], suggestion };
  }
  for (const match of text.matchAll(NUMBER)) {
    const heard = Number(match[0].replace(/,/g, ""));
    const check = checkAmount(heard);
    if (check) return { heard, label: match[0], token: match[0], suggestion: check.suggestion };
  }
  return null;
}

// English (India) mode writes big amounts as "51 000" and "1 lakh 51 000". Turn them into
// Indian digits ("51,000", "1,51,000") that the mock, the check above and extraction all read.
const LAKH = /(\d+(?:\.\d+)?)\s*(?:lakhs?|lacs?|लाख)(?:\s+(\d{1,2})(?:[\s,]?000|\s+(?:thousand|hazaa?r|हज़ार|हजार)))?(?!\d)/giu;
const SPACED_THOUSANDS = /(?<![\d,.])(\d{1,3}) (\d{3})(?![\d,])/g;

const indian = (amount) => amount.toLocaleString("en-IN");

export function normaliseAmounts(text) {
  return text
    .replace(LAKH, (_, lakhs, thousands) => indian(Math.round(Number(lakhs) * 100000) + Number(thousands || 0) * 1000))
    .replace(SPACED_THOUSANDS, (_, head, tail) => indian(Number(head + tail)));
}

export function withAmount(text, token, amount) {
  return text.replace(token, String(amount));
}
