import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getFamily } from "../api";
import { balanceChip, initials, rupees, shortDate } from "../format";
import { useMe } from "../me";

function balanceNote(balance) {
  if (balance > 0) return "You have received more than you have given.";
  if (balance < 0) return "You have given more than you have received.";
  return "Even so far.";
}

export default function FamilyDetail() {
  const { id } = useParams();
  const me = useMe();
  const members = me?.household?.members ?? [];
  const addedBy = (userId) => {
    if (!userId) return "";
    if (userId === me?.user_id) return "added by you";
    const member = members.find((m) => m.user_id === userId);
    return member?.email ? `added by ${member.email.split("@")[0]}` : "added by a family member";
  };
  const [family, setFamily] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getFamily(id)
      .then(setFamily)
      .catch((err) => setError(err.message));
  }, [id]);

  if (error) return <p className="error">{error}</p>;
  if (!family) return <p className="muted">Loading...</p>;

  const details = [family.locality, family.relation].filter(Boolean).join(" \u00B7 ");

  return (
    <div>
      <Link className="back-link" to="/ledger">{"\u2190"} Ledger</Link>
      <div className="family-hero">
        <span className="avatar big">{initials(family.display_name)}</span>
        <div>
          <h2 className="page-title">{family.display_name}</h2>
          {details && <p className="muted">{details}</p>}
          <span className={`chip ${balanceChip(family.balance).tone}`}>{balanceChip(family.balance).label}</span>
        </div>
      </div>

      <div className="stat-row">
        <div className="stat">
          <span className="stat-label">Received</span>
          <span className="stat-value">{rupees(family.total_received)}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Given</span>
          <span className="stat-value">{rupees(family.total_given)}</span>
        </div>
      </div>
      <p className="muted balance-note">
        Balance {rupees(family.balance)}. {balanceNote(family.balance)}
      </p>

      <h3 className="section-title">History</h3>
      {family.entries.length === 0 && <p className="muted">No entries yet.</p>}
      {family.entries.map((e) => (
        <div key={e.entry_id} className="entry">
          <div className="entry-head">
            <span className={`badge ${e.direction === "received" ? "ok" : "warn"}`}>
              {e.direction === "received" ? "Received" : "Given"}
            </span>
            <span className="entry-amount">{rupees(e.amount)}</span>
          </div>
          <div className="entry-meta">
            {[shortDate(e.created_at), addedBy(e.created_by), ...e.items].filter(Boolean).join(" \u00B7 ")}
          </div>
          <p className="muted">{e.raw_text}</p>
        </div>
      ))}
    </div>
  );
}