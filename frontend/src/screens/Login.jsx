import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { chooseUser, currentUserName, knownPeople } from "../identity";

// Plan B "sign in": pick who you are. Each family member does this on their own phone.
export default function Login() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const people = knownPeople();
  const current = currentUserName();

  function pick(personName) {
    if (!chooseUser(personName)) {
      setError("Please type your name.");
      return;
    }
    navigate("/");
  }

  function onSubmit(e) {
    e.preventDefault();
    pick(name);
  }

  return (
    <div className="app">
      <main className="app-main">
        <h2 className="page-title">Who is using the app?</h2>
        <p className="muted">
          Each family member picks their own name on their own phone. Everyone in the same
          household adds to one shared ledger.
        </p>
        {current && <p className="muted">Right now: {current}</p>}

        {people.length > 0 && (
          <div>
            <h3 className="section-title">On this phone</h3>
            {people.map((p) => (
              <button key={p.id} type="button" className="choice" onClick={() => pick(p.name)}>
                <span className="choice-name">{p.name}</span>
              </button>
            ))}
          </div>
        )}

        <form onSubmit={onSubmit}>
          <h3 className="section-title">{people.length > 0 ? "Someone else" : "Your name"}</h3>
          <input
            className="text-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Tanishka"
            maxLength={40}
          />
          <button className="confirm-btn form-btn" type="submit" disabled={!name.trim()}>
            Continue
          </button>
          {error && <p className="error">{error}</p>}
        </form>
      </main>
    </div>
  );
}