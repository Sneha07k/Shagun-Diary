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
