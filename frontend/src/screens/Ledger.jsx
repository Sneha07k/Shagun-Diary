import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getFamilies } from "../api";
import Greeting from "../components/Greeting";
import { balanceChip, initials, rupees, shortDate } from "../format";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "return", label: "To return" },
  { key: "settled", label: "Settled" },
  { key: "ahead", label: "Ahead" },
];

export default function Ledger() {
  const [families, setFamilies] = useState(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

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
        <Greeting />
        <h2 className="page-title">Ledger</h2>
        <p className="muted">No families yet.</p>
        <Link className="link-btn" to="/count">Add your first envelopes</Link>
      </div>
    );
  }

  const received = families.reduce((sum, f) => sum + f.total_received, 0);
  const given = families.reduce((sum, f) => sum + f.total_given, 0);
  const owing = families.filter((f) => f.balance > 0);
  const toReturn = owing.reduce((sum, f) => sum + f.balance, 0);
  const shown = families.filter((f) => filter === "all" || balanceChip(f.balance).tone === filter);

  return (
    <div>
      <Greeting />

      <div className="tiles">
        <div className="tile">
          <span className="tile-icon recv">{"\u2193"}</span>
          <span className="tile-label">Shagun received</span>
          <span className="tile-value">{rupees(received)}</span>
        </div>
        <div className="tile">
          <span className="tile-icon gave">{"\u2191"}</span>
          <span className="tile-label">Shagun given</span>
          <span className="tile-value">{rupees(given)}</span>
        </div>
        <div className="tile">
          <span className="tile-icon back">{"\u21BA"}</span>
          <span className="tile-label">To return</span>
          <span className="tile-value">{rupees(toReturn)}</span>
          <span className="tile-sub">owed to {owing.length} {owing.length === 1 ? "family" : "families"}</span>
        </div>
        <div className="tile">
          <span className="tile-icon fam">{"\u263A"}</span>
          <span className="tile-label">Families</span>
          <span className="tile-value">{families.length}</span>
        </div>
      </div>

      <h3 className="section-title serif">Family Ledger</h3>
      <div className="pills">
        {FILTERS.map((p) => (
          <button
            key={p.key}
            type="button"
            className={`pill ${filter === p.key ? "active" : ""}`}
            onClick={() => setFilter(p.key)}
          >
            {p.label}
          </button>
        ))}
      </div>

      {shown.length === 0 && <p className="muted">No families in this view.</p>}
      {shown.map((f) => {
        const chip = balanceChip(f.balance);
        return (
          <Link key={f.family_id} to={`/families/${f.family_id}`} className="family-card">
            <span className="avatar">{initials(f.display_name)}</span>
            <div className="family-body">
              <div className="entry-head">
                <span className="entry-who">{f.display_name}</span>
                <span className={`chip ${chip.tone}`}>{chip.label}</span>
              </div>
              <div className="entry-meta">
                {[f.locality, f.relation].filter(Boolean).join(" \u00B7 ") || "No details yet"}
              </div>
              <div className="family-foot">
                <span>Received {rupees(f.total_received)}</span>
                <span>Given {rupees(f.total_given)}</span>
                <span>{shortDate(f.last_entry_at)}</span>
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}