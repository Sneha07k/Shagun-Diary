import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getSession, confirmSession } from "../api";
import EntryCard from "../components/EntryCard";

// auto_link starts selected; new_family defaults to "new";
// ask_user must be chosen by the user (a wrong merge is worse than a duplicate).
function initialChoice(entry) {
  if (entry.decision === "auto_link") {
    return { action: "link", family_id: entry.suggested_family_id };
  }
  if (entry.decision === "new_family") return { action: "new" };
  return null;
}

export default function Review() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [choices, setChoices] = useState({});
  const [edits, setEdits] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getSession(sessionId)
      .then((s) => {
        setSession(s);
        const start = {};
        (s.entries || []).forEach((e) => (start[e.index] = initialChoice(e)));
        setChoices(start);
      })
      .catch((err) => setError(err.message));
  }, [sessionId]);

  if (error) return <p className="error">{error}</p>;
  if (!session) return <p className="muted">Loading...</p>;
  if (session.status === "failed") {
    return <p className="error">Processing failed: {session.error}</p>;
  }
  if (session.status !== "ready") {
    return <p className="muted">Still working ({session.status})...</p>;
  }

  const entries = session.entries;
  const undecided = entries.filter((e) => !choices[e.index]).length;

  async function onConfirm() {
    setSaving(true);
    setError("");
    const decisions = entries.map((e) => ({ index: e.index, ...choices[e.index], ...edits[e.index] }));
    try {
      await confirmSession(sessionId, decisions);
      navigate("/ledger");
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <div>
      <h2 className="page-title">Review {entries.length} entries</h2>
      <p className="muted">Check who each envelope is from.</p>
      <p className="transcript">{session.transcript}</p>

      {entries.map((e) => (
        <EntryCard
          key={e.index}
          entry={e}
          choice={choices[e.index]}
          onChange={(c) => setChoices({ ...choices, [e.index]: c })}
          edit={edits[e.index]}
          onEdit={(patch) => setEdits({ ...edits, [e.index]: patch })}
        />
      ))}

      <div className="confirm-bar">
        <button
          className="confirm-btn"
          disabled={undecided > 0 || saving}
          onClick={onConfirm}
        >
          {undecided > 0
            ? `Choose for ${undecided} more`
            : saving
            ? "Saving..."
            : "Confirm all"}
        </button>
        {error && <p className="error">{error}</p>}
      </div>
    </div>
  );
}