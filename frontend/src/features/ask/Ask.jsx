import { useState } from "react";
import { useLocation } from "react-router-dom";
import HindiKeyboard from "../live/HindiKeyboard";
import { ask } from "./api";
import "./ask.css";

const EXAMPLES = ["Sharma ji Rohini wale ko kitna dena hai?", "Sunita bua ko kitna dena hai?"];

function rupees(amount) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export default function Ask() {
  const location = useLocation();
  const [question, setQuestion] = useState(location.state?.question ?? ""); // asked from the Aangan
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hindiKeys, setHindiKeys] = useState(false);

  async function submit(text) {
    if (!text.trim() || loading) return;
    setQuestion(text);
    setLoading(true);
    setError("");
    try {
      setResult(await ask(text.trim()));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // "Which one?" answers offer the candidates as follow-up questions.
  const choices = result && !result.suggested_amount && !result.family ? result.candidates.slice(0, 3) : [];

  return (
    <div className="ask">
      <h2>Kitna dena hai?</h2>
      <p className="ask-hint">Ask how much shagun to give. The answer is based on what they gave you.</p>

      <form className="ask-form" onSubmit={(e) => { e.preventDefault(); submit(question); }}>
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={hindiKeys ? "सुनीता बुआ को कितना देना है?" : "Sharma ji Rohini wale ko kitna dena hai?"}
          maxLength={500}
          inputMode={hindiKeys ? "none" : undefined} // keep the phone's own keyboard away while ours is open
        />
        <button type="submit" disabled={loading}>{loading ? "…" : "Ask"}</button>
        <button
          type="button"
          className={`hk-toggle ${hindiKeys ? "on" : ""}`}
          onClick={() => setHindiKeys((open) => !open)}
          title="Hindi keyboard"
          aria-pressed={hindiKeys}
        >
          अ
        </button>
      </form>
      {hindiKeys && <HindiKeyboard value={question} onChange={setQuestion} onDone={() => submit(question)} doneLabel="Ask" />}

      {!result && !loading && (
        <div className="ask-chips">
          {EXAMPLES.map((q) => <button key={q} onClick={() => submit(q)}>{q}</button>)}
        </div>
      )}

      {error && <p className="ask-error">{error}</p>}

      {result && !loading && (
        <div className="ask-result">
          {result.suggested_amount && <div className="ask-amount">{rupees(result.suggested_amount)}</div>}
          <p>{result.answer}</p>

          {choices.length > 0 && (
            <div className="ask-chips">
              {choices.map((c) => (
                <button key={c.family_id} onClick={() => submit(`${c.display_name} ${c.locality || ""} ko kitna dena hai?`)}>
                  {c.display_name}{c.locality ? ` (${c.locality})` : ""}
                </button>
              ))}
            </div>
          )}

          {result.sources.length > 0 && (
            <>
              <h3>History with {result.family.display_name}</h3>
              <ul className="ask-sources">
                {result.sources.map((s) => (
                  <li key={s.entry_id}>
                    <span>{(s.created_at || "").slice(0, 10)}</span>
                    <span>{s.direction === "received" ? "They gave" : "We gave"}</span>
                    <span className="ask-src-amount">{s.amount ? rupees(s.amount) : "—"}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}
