import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { checkAmount, findMisheard, normaliseAmounts, withAmount } from "./amountCheck";
import { postEntriesText, postPhoto } from "./api";
import HindiKeyboard from "./HindiKeyboard";
import { photoToJpegBase64 } from "./photo";
import { addPhrase, flush, hasAmount } from "./splitEnvelopes";
import { useSpeech } from "./useSpeech";
import "./live.css";

const PAUSE_MS = 2500; // an envelope with an amount is finished after this much silence

const LANGS = [
  { code: "hi-IN", label: "Hindi" },
  { code: "en-IN", label: "English (India)" },
];

function who(mention) {
  const name = [mention.given_name, mention.surname].filter(Boolean).join(" ");
  return name || mention.relation || mention.raw_text;
}

// Did Chrome show words while you spoke that its final text left out?
function lostWords(draft, text) {
  const final = text.toLowerCase();
  return Boolean(draft) && draft.toLowerCase().split(/\s+/).some((word) => !final.includes(word));
}

function rupees(amount) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function matchLabel(entry) {
  if (entry.decision === "auto_link") return `✓ ${entry.candidates[0]?.display_name}`;
  if (entry.decision === "ask_user") return "Which one?";
  return "New family";
}

export default function LiveCounting() {
  const [lang, setLang] = useState("hi-IN");
  const [envelopes, setEnvelopes] = useState([]);
  const [pending, setPending] = useState("");
  const [heard, setHeard] = useState([]);
  const [typed, setTyped] = useState("");
  const [hindiKeys, setHindiKeys] = useState(false);
  const pendingRef = useRef("");
  const nextId = useRef(1);

  // Options, not positional arguments, so callbacks like forEach can't fill them by accident.
  // `request` lets photos share the card flow; `id` replaces an existing card in place;
  // `confirmed` means the user already approved an unusual amount.
  const send = useCallback(async (text, { request = () => postEntriesText(text), id = nextId.current++,
    confirmed = false } = {}) => {
    const card = { id, text, request, confirmed, status: "sending" };
    setEnvelopes((list) => (list.some((e) => e.id === id)
      ? list.map((e) => (e.id === id ? card : e))
      : [card, ...list]));
    try {
      const session = await request();
      setEnvelopes((list) => list.map((e) => (
        e.id === id ? { ...e, status: "ready", session, text: session.transcript || e.text } : e
      )));
    } catch (err) {
      setEnvelopes((list) => list.map((e) => (e.id === id ? { ...e, status: "failed", error: err.message } : e)));
    }
  }, []);

  // An amount that looks misheard (50100 for "paanch hazaar ek sau") waits for one tap instead of being sent.
  const queue = useCallback((said) => {
    const text = normaliseAmounts(said); // "1 lakh 51 000" -> "1,51,000"
    const misheard = findMisheard(text);
    if (!misheard) return send(text);
    setEnvelopes((list) => [{ id: nextId.current++, text, misheard, status: "check" }, ...list]);
  }, [send]);

  const apply = useCallback((step) => {
    pendingRef.current = step.pending;
    setPending(step.pending);
    step.done.forEach((text) => queue(text));
  }, [queue]);

  const onPhrase = useCallback((phrase, { draft, rescued } = {}) => {
    setHeard((list) => [...list, { text: phrase.trim(), draft: draft?.trim(), rescued }]);
    apply(addPhrase(pendingRef.current, phrase));
  }, [apply]);

  const speech = useSpeech({ lang, onPhrase });

  // A finished-sounding envelope followed by silence is sent without waiting for the next one.
  useEffect(() => {
    if (!pending || !hasAmount(pending)) return;
    const timer = setTimeout(() => apply(flush(pendingRef.current)), PAUSE_MS);
    return () => clearTimeout(timer);
  }, [pending, apply]);

  function stopAndSend() {
    speech.stop();
    apply(flush(pendingRef.current));
  }

  function retry(envelope) {
    send(envelope.text, { request: envelope.request, id: envelope.id, confirmed: envelope.confirmed });
  }

  function chooseAmount(envelope, amount) {
    send(withAmount(envelope.text, envelope.misheard.token, amount), { id: envelope.id });
  }

  function keepAsHeard(envelope) {
    send(envelope.text, { id: envelope.id, confirmed: true });
  }

  function edit(envelope) {
    setEnvelopes((list) => list.filter((e) => e.id !== envelope.id));
    setTyped(envelope.text);
  }

  function submitTyped() {
    if (typed.trim()) queue(typed.trim());
    setTyped("");
  }

  function addTyped(event) {
    event.preventDefault();
    submitTyped();
  }

  // Hindi keyboard: a whole word gets a space before and after, so names stay separate.
  function typeWord(word) {
    setTyped((text) => `${text && !text.endsWith(" ") ? `${text} ` : text}${word} `);
  }

  async function addPhoto(event) {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow picking the same photo again
    if (!file) return;
    send("📷 Reading photo…", { request: async () => postPhoto(await photoToJpegBase64(file)) });
  }

  const entries = envelopes.flatMap((e) => (e.session?.entries || []));
  const total = entries.reduce((sum, entry) => sum + (entry.mention.amount || 0), 0);

  return (
    <div className="live">
      <h2>Live counting</h2>
      <p className="live-hint">Read each envelope aloud: name, place, amount. Say "agla" to move on.</p>

      <div className="live-stats">
        <div><strong>{entries.length}</strong> envelopes</div>
        <div><strong>{rupees(total)}</strong> total</div>
      </div>

      {speech.supported ? (
        <div className="live-controls">
          <select value={lang} onChange={(e) => setLang(e.target.value)} disabled={speech.listening}>
            {LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
          </select>
          {speech.listening
            ? <button className="live-mic on" onClick={stopAndSend}>■ Stop</button>
            : <button className="live-mic" onClick={speech.start}>🎤 Start counting</button>}
        </div>
      ) : (
        <p className="live-warn">Voice needs Chrome (or Android Chrome). You can still type envelopes below.</p>
      )}
      {speech.listening && (
        <p className={`live-mic-status ${speech.ready ? "ready" : ""}`}>
          {speech.ready ? "🔴 Listening, speak now" : "Starting the mic… wait a moment before speaking"}
        </p>
      )}
      {speech.error && <p className="live-warn">{speech.error}</p>}

      {(pending || speech.interim) && (
        <div className="live-now">
          {pending} <span className="live-interim">{speech.interim}</span>
        </div>
      )}

      <form className="live-type" onSubmit={addTyped}>
        <input
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder={hindiKeys ? "सुनीता बुआ 5100" : "Or type: Sunita bua 5100"}
          inputMode={hindiKeys ? "none" : undefined} // keep the phone's own keyboard away while ours is open
        />
        <button type="submit">Add</button>
        <button
          type="button"
          className={`live-photo ${hindiKeys ? "on" : ""}`}
          onClick={() => setHindiKeys((open) => !open)}
          title="Hindi keyboard"
          aria-pressed={hindiKeys}
        >
          अ
        </button>
        <label className="live-photo" title="Photo of an envelope">
          📷
          <input type="file" accept="image/*" capture="environment" onChange={addPhoto} hidden />
        </label>
      </form>
      {hindiKeys && (
        <HindiKeyboard
          onType={(text) => setTyped((current) => current + text)}
          onWord={typeWord}
          onBackspace={() => setTyped((current) => current.slice(0, -1))}
          onDone={submitTyped}
        />
      )}

      <ul className="live-list">
        {envelopes.map((envelope) => (
          <li key={envelope.id} className={`live-card ${envelope.status}`}>
            <div className="live-said">"{envelope.text}"</div>
            {envelope.status === "check" && (
              <div className="live-check">
                Heard {envelope.misheard.heard ? rupees(envelope.misheard.heard) : `"${envelope.misheard.label}"`}.{" "}
                {envelope.misheard.suggestion ? `Did you mean ${rupees(envelope.misheard.suggestion)}?` : "Is that right?"}
                <div className="live-choices">
                  {envelope.misheard.suggestion && (
                    <button className="primary" onClick={() => chooseAmount(envelope, envelope.misheard.suggestion)}>
                      {rupees(envelope.misheard.suggestion)}
                    </button>
                  )}
                  <button onClick={() => keepAsHeard(envelope)}>
                    {!envelope.misheard.heard ? "Keep as heard"
                      : `${envelope.misheard.suggestion ? "Keep" : "Yes,"} ${rupees(envelope.misheard.heard)}`}
                  </button>
                  <button onClick={() => edit(envelope)}>Edit</button>
                </div>
              </div>
            )}
            {envelope.status === "sending" && <div className="live-status">Reading…</div>}
            {envelope.status === "failed" && (
              <div className="live-status">
                {envelope.error} <button onClick={() => retry(envelope)}>Retry</button>
              </div>
            )}
            {envelope.session?.entries.map((entry) => {
              // Amounts the server read itself (photos, amounts in words) are only checked here.
              const check = !envelope.confirmed && checkAmount(entry.mention.amount);
              return (
                <div key={entry.index}>
                  <div className="live-entry">
                    <span>{who(entry.mention)}</span>
                    <span className={`live-badge ${entry.decision}`}>{matchLabel(entry)}</span>
                    <span className="live-amount">
                      {entry.mention.amount ? rupees(entry.mention.amount) : "₹?"}
                    </span>
                  </div>
                  {check && (
                    <div className="live-check">
                      ⚠ Check amount
                      {check.suggestion && ` — did you mean ${rupees(check.suggestion)}?`}
                      {" "}Fix it on Review.
                    </div>
                  )}
                </div>
              );
            })}
            {envelope.session && <Link to={`/review/${envelope.session.session_id}`}>Review →</Link>}
          </li>
        ))}
      </ul>

      {heard.length > 0 && (
        <details className="live-debug">
          <summary>What the browser heard ({heard.length} {heard.length === 1 ? "phrase" : "phrases"})</summary>
          <ol>
            {heard.map((phrase, i) => (
              <li key={i}>
                {phrase.text}
                {phrase.rescued && <small> (kept: Chrome stopped before finishing it)</small>}
                {lostWords(phrase.draft, phrase.text) && (
                  <small className="live-draft">while speaking it showed: "{phrase.draft}"</small>
                )}
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}
