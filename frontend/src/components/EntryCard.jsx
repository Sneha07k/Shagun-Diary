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

export default function EntryCard({ entry, choice, onChange }) {
  const { mention, decision, candidates } = entry;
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

  return (
    <div className={`entry ${pending ? "pending" : ""}`}>
      <div className="entry-head">
        <span className="entry-who">{who}</span>
        <span className="entry-amount">
          {mention.direction === "given" ? "gave " : ""}
          {"\u20B9"}
          {mention.amount ?? "?"}
        </span>
      </div>
      <div className="entry-meta">{meta || mention.raw_text}</div>
      {pending && <p className="pending-note">Choose one</p>}

      {mention.needs_review && <span className="badge warn">Please check this</span>}
      {decision === "auto_link" && <span className="badge ok">Matched automatically</span>}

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