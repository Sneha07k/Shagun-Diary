import { useState } from "react";
import { Link } from "react-router-dom";
import { useMe } from "../me";
import { shortDate } from "../format";
import { currentUserName } from "../identity";

export default function HouseholdInfo() {
  const me = useMe();
  const household = me.household;
  const members = household.members ?? [];
  const [note, setNote] = useState("");

  async function share() {
    const text = `Join our family ledger on Shagun Diary with this code: ${household.invite_code}`;
    try {
      if (navigator.share) {
        await navigator.share({ text });
      } else {
        await navigator.clipboard.writeText(household.invite_code);
        setNote("Code copied");
      }
    } catch {
      setNote("Could not share. Copy the code by hand.");
    }
  }

  return (
    <div>
      <h2 className="page-title">{household.name}</h2>
      <p className="muted">Everyone with this code adds to the same ledger.</p>

      <p className="invite-code">{household.invite_code}</p>
      <button className="confirm-btn" onClick={share}>
        {navigator.share ? "Share code" : "Copy code"}
      </button>
      {note && <p className="muted center-text">{note}</p>}

      <h3 className="section-title">Members ({members.length || 1})</h3>
      {members.length === 0 && <p className="muted">Only you so far.</p>}
      {members.map((m) => (
        <div key={m.user_id} className="member">
          <span className="entry-who">
            {m.email || "Family member"}
            {m.user_id === me.user_id ? " (you)" : ""}
          </span>
          <span className="muted">joined {shortDate(m.joined_at)}</span>
        </div>
      ))}

      <Link className="link-btn" to="/household">Join a different ledger</Link>
      {currentUserName() && (
        <p className="muted">
          Signed in as {currentUserName()}. <Link className="link-btn" to="/login">Switch person</Link>
        </p>
      )}
    </div>
  );
}