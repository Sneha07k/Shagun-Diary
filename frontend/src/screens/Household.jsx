import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createHousehold, joinHousehold } from "../api";

export default function Household() {
  const navigate = useNavigate();
  const [mode, setMode] = useState("create"); // create | join
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [created, setCreated] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "create") {
        setCreated(await createHousehold(name.trim()));
        setBusy(false);
      } else {
        await joinHousehold(code.trim().toUpperCase());
        navigate("/");
      }
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="app">
      <main className="app-main">
        {created ? (
          <div>
            <h2 className="page-title">{created.name} is ready</h2>
            <p className="muted">
              Share this code with your family. They enter it to join the same ledger.
            </p>
            <p className="invite-code">{created.invite_code}</p>
            <button className="confirm-btn" onClick={() => navigate("/")}>
              Continue
            </button>
          </div>
        ) : (
          <form onSubmit={onSubmit}>
            <h2 className="page-title">Your family ledger</h2>
            <p className="muted">
              Everyone in the family adds envelopes to one shared ledger.
            </p>

            <div className="tabs">
              <button type="button" className={mode === "create" ? "active" : ""} onClick={() => setMode("create")}>
                Start a new ledger
              </button>
              <button type="button" className={mode === "join" ? "active" : ""} onClick={() => setMode("join")}>
                Join with a code
              </button>
            </div>

            {mode === "create" ? (
              <input
                className="text-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Family name, e.g. Joshi parivar"
                maxLength={60}
                disabled={busy}
              />
            ) : (
              <input
                className="text-input code-input"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="6-letter code"
                maxLength={6}
                disabled={busy}
              />
            )}

            <button
              className="confirm-btn form-btn"
              type="submit"
              disabled={busy || (mode === "create" ? !name.trim() : code.trim().length !== 6)}
            >
              {busy ? "Please wait..." : mode === "create" ? "Create ledger" : "Join ledger"}
            </button>
            {error && <p className="error">{error}</p>}
          </form>
        )}
      </main>
    </div>
  );
}