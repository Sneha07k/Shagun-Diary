import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getFamilies } from "../api";
import { rupees, shortDate } from "../format";

export default function Ledger() {
  const [families, setFamilies] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getFamilies()
      .then(setFamilies)
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!families) return <p className="muted">Loading...</p>;

  if (families.length === 0) {
    return (
      <div>
        <h2 className="page-title">Ledger</h2>
        <p className="muted">No families yet.</p>
        <Link className="link-btn" to="/">Add your first envelopes</Link>
      </div>
    );
  }

  const received = families.reduce((sum, f) => sum + f.total_received, 0);
  const given = families.reduce((sum, f) => sum + f.total_given, 0);

  return (
    <div>
      <h2 className="page-title">Ledger</h2>
      <p className="muted">{families.length} families</p>

      <div className="stat-row">
        <div className="stat">
          <span className="stat-label">Received</span>
          <span className="stat-value">{rupees(received)}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Given</span>
          <span className="stat-value">{rupees(given)}</span>
        </div>
      </div>

      {families.map((f) => (
        <Link key={f.family_id} to={`/families/${f.family_id}`} className="family-card">
          <div className="entry-head">
            <span className="entry-who">{f.display_name}</span>
            <span className="entry-amount">{rupees(f.balance)}</span>
          </div>
          <div className="entry-meta">
            {[f.locality, f.relation].filter(Boolean).join(" \u00B7 ") || "No details yet"}
          </div>
          <div className="family-foot">
            <span>Received {rupees(f.total_received)}</span>
            <span>Given {rupees(f.total_given)}</span>
            <span>{shortDate(f.last_entry_at)}</span>
          </div>
        </Link>
      ))}
    </div>
  );
}