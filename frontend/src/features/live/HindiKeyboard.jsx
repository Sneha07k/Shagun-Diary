import "./hindiKeyboard.css";

// On-screen Hindi keyboard, so nobody has to change phone settings to type in Hindi.
// Used by Live counting and Ask; any screen with a text box can use it:
//   <HindiKeyboard value={text} onChange={setText} onDone={submit} doneLabel="Ask" />
// Give that text box inputMode="none" while the keyboard is open, so the phone's own
// keyboard stays away.
// Digits stay 0-9 (not ०-९) because amounts are read as ordinary numbers.

const WORDS = ["जी", "बुआ", "मौसी", "मामा", "चाचा", "ताऊ", "अंकल", "आंटी", "वाले", "और", "मिठाई"];
const VOWELS = ["अ", "आ", "इ", "ई", "उ", "ऊ", "ए", "ऐ", "ओ", "औ", "ऋ"];
const SIGNS = ["ा", "ि", "ी", "ु", "ू", "े", "ै", "ो", "ौ", "ं", "ँ", "्"]; // vowel signs, shown on ◌
const CONSONANTS = [
  "क", "ख", "ग", "घ", "च", "छ", "ज", "झ", "ट", "ठ", "ड", "ढ", "ण", "त", "थ", "द", "ध", "न",
  "प", "फ", "ब", "भ", "म", "य", "र", "ल", "व", "श", "ष", "स", "ह", "क्ष", "त्र", "ज्ञ",
];
const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];

// A whole word gets a space before and after, so names stay separate.
function withWord(text, word) {
  return `${text && !text.endsWith(" ") ? `${text} ` : text}${word} `;
}

export default function HindiKeyboard({ value, onChange, onDone, doneLabel = "Add" }) {
  const key = (text, label = text) => (
    <button type="button" key={text} className="hk-key" onClick={() => onChange(value + text)}>{label}</button>
  );
  return (
    <div className="hk" role="group" aria-label="Hindi keyboard">
      <div className="hk-row">
        {WORDS.map((word) => (
          <button type="button" key={word} className="hk-key hk-word" onClick={() => onChange(withWord(value, word))}>
            {word}
          </button>
        ))}
      </div>
      <div className="hk-row hk-grid">{VOWELS.map((v) => key(v))}</div>
      <div className="hk-row hk-grid">{SIGNS.map((s) => key(s, `◌${s}`))}</div>
      <div className="hk-row hk-grid">{CONSONANTS.map((c) => key(c))}</div>
      <div className="hk-row hk-grid">{DIGITS.map((d) => key(d))}</div>
      <div className="hk-row">
        <button type="button" className="hk-key hk-wide" onClick={() => onChange(value.slice(0, -1))} aria-label="Backspace">
          ⌫
        </button>
        <button type="button" className="hk-key hk-space" onClick={() => onChange(`${value} `)}>Space</button>
        <button type="button" className="hk-key hk-done" onClick={onDone}>{doneLabel}</button>
      </div>
    </div>
  );
}
