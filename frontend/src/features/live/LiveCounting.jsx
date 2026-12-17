import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { checkAmount } from "./amountCheck";
import { postEntriesText, postPhoto } from "./api";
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
  const pendingRef = useRef("");
  const nextId = useRef(1);

  // `request` lets photos share the same card flow; the card's text becomes what was read.
  const send = useCallback(async (text, request = () => postEntriesText(text)) => {
    const id = nextId.current++;
    setEnvelopes((list) => [{ id, text, request, status: "sending" }, ...list]);
    try {
      const session = await request();
      setEnvelopes((list) => list.map((e) => (
        e.id === id ? { ...e, status: "ready", session, text: session.transcript || e.text } : e
      )));
    } catch (err) {
      setEnvelopes((list) => list.map((e) => (e.id === id ? { ...e, status: "failed", error: err.message } : e)));
    }
  }, []);

  const apply = useCallback((step) => {
    pendingRef.current = step.pending;
    setPending(step.pending);
    step.done.forEach((text) => send(text)); // not forEach(send): its index would arrive as `request`
  }, [send]);

  const onPhrase = useCallback((phrase) => {
    setHeard((list) => [...list, phrase.trim()]);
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
    setEnvelopes((list) => list.filter((e) => e.id !== envelope.id));
    send(envelope.text, envelope.request);
  }

  function addTyped(event) {
    event.preventDefault();
    if (typed.trim()) send(typed.trim());
    setTyped("");
  }

  async function addPhoto(event) {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow picking the same photo again
    if (!file) return;
    send("📷 Reading photo…", async () => postPhoto(await photoToJpegBase64(file)));
  }

  const entries = envelopes.flatMap((e) => (e.session?.entries || []));
  const total = entries.reduce((sum, entry) => sum + (entry.mention.amount || 0), 0);

  return (
    <div className="live">
      <h2>Live counting</h2>
      <p className="live-hint">Read each envelope aloud: name, place, amount. Say "agla" to move on.</p>

      <div className="live-stats">
        <div><strong>{entries.length}</strong> envelopes</div>
        <div><strong>₹{total.toLocaleString("en-IN")}</strong> total</div>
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
      {speech.error && <p className="live-warn">{speech.error}</p>}

      {(pending || speech.interim) && (
        <div className="live-now">
          {pending} <span className="live-interim">{speech.interim}</span>
        </div>
      )}

      <form className="live-type" onSubmit={addTyped}>
        <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Or type: Sunita bua 5100" />
        <button type="submit">Add</button>
        <label className="live-photo" title="Photo of an envelope">
          📷
          <input type="file" accept="image/*" capture="environment" onChange={addPhoto} hidden />
        </label>
      </form>

      <ul className="live-list">
        {envelopes.map((envelope) => (
          <li key={envelope.id} className={`live-card ${envelope.status}`}>
            <div className="live-said">"{envelope.text}"</div>
            {envelope.status === "sending" && <div className="live-status">Reading…</div>}
            {envelope.status === "failed" && (
              <div className="live-status">
                {envelope.error} <button onClick={() => retry(envelope)}>Retry</button>
              </div>
            )}
            {envelope.session?.entries.map((entry) => {
              const check = checkAmount(entry.mention.amount);
              return (
                <div key={entry.index}>
                  <div className="live-entry">
                    <span>{who(entry.mention)}</span>
                    <span className={`live-badge ${entry.decision}`}>{matchLabel(entry)}</span>
                    <span className="live-amount">
                      {entry.mention.amount ? `₹${entry.mention.amount.toLocaleString("en-IN")}` : "₹?"}
                    </span>
                  </div>
                  {check && (
                    <div className="live-check">
                      ⚠ Check amount
                      {check.suggestion && ` — did you mean ₹${check.suggestion.toLocaleString("en-IN")}?`}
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
          <ol>{heard.map((phrase, i) => <li key={i}>{phrase}</li>)}</ol>
        </details>
      )}
    </div>
  );
}
