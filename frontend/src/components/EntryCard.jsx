import { useState } from "react";

const isBad = (reason) =>
  reason.startsWith("different") || reason.startsWith("linked to someone else");

function Choice({ selected, onClick, children }) {
  return (
    <button
      type="button"
      className={`choice ${selected ? "selected" : ""}`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

// `edit` holds only what the user changed: { amount?, direction? }.
export default function EntryCard({ entry, choice, onChange, edit = {}, onEdit }) {
  const { mention, decision, candidates } = entry;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");

  const amount = edit.amount ?? mention.amount;
  const direction = edit.direction ?? mention.direction;
  const edited = edit.amount !== undefined || edit.direction !== undefined;

  const name = [mention.given_name, mention.surname].filter(Boolean).join(" ");
  const who =
    name ||
    (mention.linked_person && mention.relation
      ? `${mention.linked_person} ke ${mention.relation}`
      : mention.relation) ||
    "Unknown";
  // When the relation is already the title, don't repeat it underneath.
  const meta = [mention.locality, name ? mention.relation : null, ...mention.items]
    .filter(Boolean)
    .join(" \u00B7 ");
  const pending = !choice;

  function applyEdit(patch) {
    const next = { ...edit, ...patch };
    for (const key of Object.keys(next)) {
      if (next[key] === undefined) delete next[key];
    }
    onEdit(next);
  }

  function startEdit() {
    setDraft(amount == null ? "" : String(amount));
    setEditing(true);
  }

  function saveAmount() {
    const n = Number.parseInt(draft, 10);
    if (!Number.isNaN(n) && n >= 0) {
      applyEdit({ amount: n === mention.amount ? undefined : n });
    }
    setEditing(false);
  }

  function toggleDirection() {
    const next = direction === "received" ? "given" : "received";
    applyEdit({ direction: next === mention.direction ? undefined : next });
  }

  return (
    <div className={`entry ${pending ? "pending" : ""}`}>
      <div className="entry-head">
        <span className="entry-who">{who}</span>
        <button
          type="button"
          className="amount-btn"
          onClick={startEdit}
          aria-label="Edit amount"
        >
          {direction === "given" ? "gave " : ""}
          {"\u20B9"}
          {amount ?? "?"} {"\u270E"}
        </button>
      </div>

      {editing && (
        <div className="edit-row">
          <input
            className="text-input amount-input"
            type="number"
            inputMode="numeric"
            min="0"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            autoFocus
          />
          <button type="button" className="mini-btn" onClick={saveAmount}>
            Done
          </button>
          <button type="button" className="mini-btn ghost" onClick={() => setEditing(false)}>
            Cancel
          </button>
        </div>
      )}

      <div className="entry-meta">{meta || mention.raw_text}</div>
      {pending && <p className="pending-note">Choose one</p>}

      {mention.needs_review && <span className="badge warn">Please check this</span>}
      {decision === "auto_link" && <span className="badge ok">Matched automatically</span>}
      {edited && <span className="badge ok">Edited</span>}
      <button type="button" className="dir-toggle" onClick={toggleDirection}>
        {direction === "received" ? "Received" : "Given"} (change)
      </button>

      {candidates.map((c) => (
        <Choice
          key={c.family_id}
          selected={choice?.action === "link" && choice.family_id === c.family_id}
          onClick={() => onChange({ action: "link", family_id: c.family_id })}
        >
          <span className="choice-name">
            {c.display_name}
            {c.locality ? ` (${c.locality})` : ""}
          </span>
          <span className="choice-score">{Math.round(c.score * 100)}%</span>
          <ul className="reasons">
            {c.reasons.map((r) => (
              <li key={r} className={isBad(r) ? "bad" : "good"}>
                {r}
              </li>
            ))}
          </ul>
        </Choice>
      ))}

      <Choice
        selected={choice?.action === "new"}
        onClick={() => onChange({ action: "new" })}
      >
        <span className="choice-name">None of these, new family</span>
      </Choice>

      <Choice
        selected={choice?.action === "skip"}
        onClick={() => onChange({ action: "skip" })}
      >
        <span className="choice-name">Skip this entry</span>
      </Choice>
    </div>
  );
}