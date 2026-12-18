import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createEntriesFromText } from "../api";
import Greeting from "../components/Greeting";
import UpcomingReminder from "../components/UpcomingReminder";

const EXAMPLE =
  "Sharma ji Rohini wale, ikkis sau aur mithai ka dabba. Sharma uncle, gyarah sau. Sunita bua, ikyavan sau. Pinky ke sasural wale, do hazaar ek sau. Rakesh Sharma ji Rohini se, paanch hazaar ek sau.";

export default function Record() {
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e) {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    setError("");
    try {
      const session = await createEntriesFromText(text.trim());
      if (session.status === "failed") {
        throw new Error(session.error || "Could not read that. Please try again.");
      }
      navigate(`/review/${session.session_id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <Greeting />
      <UpcomingReminder />
      <div className="banner">
        <span className="banner-tag">COUNTING NIGHT</span>
        <h2 className="banner-title">Counting night, solved.</h2>
        <p>Read the envelopes aloud or type them in. When two families look alike, we ask instead of guessing.</p>
      </div>
      <h3 className="section-title serif">Add envelopes</h3>
      <p className="muted">
        Type or paste what was read out, for example "Sharma ji Rohini wale, ikkis sau".
        You can check every entry before it is saved.
      </p>

      <textarea
        className="text-input"
        rows={8}
        maxLength={5000}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Sharma ji Rohini wale, ikkis sau aur mithai ka dabba..."
        disabled={busy}
      />

      <button
        type="button"
        className="link-btn"
        onClick={() => setText(EXAMPLE)}
        disabled={busy}
      >
        Use an example
      </button>

      <button className="confirm-btn" type="submit" disabled={busy || !text.trim()}>
        {busy ? "Reading..." : "Read entries"}
      </button>
      {error && <p className="error">{error}</p>}
    </form>
  );
}