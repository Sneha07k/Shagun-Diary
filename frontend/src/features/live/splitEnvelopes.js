// Turn a stream of spoken phrases into finished envelopes.
//
// An envelope is "finished" once it has an amount AND the next phrase starts
// something new. "Sharma ji Rohini wale ikkis sau" + "aur mithai" stays one
// envelope; "Sharma ji ... ikkis sau" + "Sunita bua ..." becomes two.
// Saying "next" / "agla" finishes the current envelope straight away, even in the
// middle of a phrase: Chrome often hears several envelopes as one phrase.
// Inside a phrase, a sentence end (". ") or "then" / "phir" also starts a new
// envelope, but only once the current one has an amount, like a pause does.
// Extraction (Bedrock) still splits batches, so an occasional merged pair is fine.

const SCALE_WORDS = /\b(sau|hundred|hazaa?r|hajar|thousand|lakh|lac|k)\b/i;
const DEVANAGARI_SCALE = /(^|\s)(सौ|हज़ार|हजार|लाख)(\s|$)/;
const DIGITS = /(\d{3,}|\d{1,3}(,\d{2,3})+|[०-९]{3,})/; // 3+ digits: shagun is never under ₹100
const CONTINUES = /^(aur|and|plus|with|along|including|saath|sath|also|और|साथ)(\s|$)/i;
// Whole words only (\b doesn't work for Devanagari, so match on spaces).
const NEXT = /(?:^|\s)(?:next|agla|agli|अगला|अगली)[.!,।]?(?=\s|$)/giu;
// Where a new envelope may start: after a sentence end, or before "then" / "phir".
const MAY_START = /(?<=[.!?।])\s+|\s+(?=(?:and\s+)?(?:then|phir|फिर)(?:\s|$))/iu;
const LEADING_THEN = /^(?:and\s+)?(?:then|phir|फिर)[,]?\s+/iu; // "then Sunita auntie ..." -> "Sunita auntie ..."

export function hasAmount(text) {
  return DIGITS.test(text) || SCALE_WORDS.test(text) || DEVANAGARI_SCALE.test(text);
}

function addPart(pending, said) {
  if (!said) return { pending, done: [] };
  if (pending && hasAmount(pending) && !CONTINUES.test(said)) {
    return { pending: said.replace(LEADING_THEN, "") || said, done: [pending] };
  }
  return { pending: pending ? `${pending} ${said}` : said, done: [] };
}

// Each piece is treated like a separate phrase: it starts a new envelope only if the
// current one already has an amount and the piece doesn't continue it ("aur mithai").
function addPieces(pending, text) {
  let step = { pending, done: [] };
  const done = [];
  for (const piece of text.split(MAY_START).map((p) => p.trim()).filter(Boolean)) {
    step = addPart(step.pending, piece);
    done.push(...step.done);
  }
  return { pending: step.pending, done };
}

// Returns { pending, done }: the envelope still being spoken, and any just finished.
export function addPhrase(pending, phrase) {
  const [first, ...afterNext] = phrase.split(NEXT).map((part) => part.trim());
  let step = addPieces(pending, first);
  const done = [...step.done];
  for (const part of afterNext) {
    done.push(...flush(step.pending).done);
    step = addPieces("", part);
    done.push(...step.done);
  }
  return { pending: step.pending, done };
}

export function flush(pending) {
  return { pending: "", done: pending.trim() ? [pending.trim()] : [] };
}
