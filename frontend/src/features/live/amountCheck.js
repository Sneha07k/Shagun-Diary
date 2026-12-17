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

// The first number in an envelope's text that looks misheard, before it is sent.
export function findMisheard(text) {
  for (const match of text.matchAll(NUMBER)) {
    const heard = Number(match[0].replace(/,/g, ""));
    const check = checkAmount(heard);
    if (check) return { heard, token: match[0], suggestion: check.suggestion };
  }
  return null;
}

export function withAmount(text, token, amount) {
  return text.replace(token, String(amount));
}
