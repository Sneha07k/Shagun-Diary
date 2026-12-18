import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getEvents, getFamilies } from "../api";
import { ArchShape, Divider, Kalash, Lotus, LotusBud, LotusPad, Parrot, ScallopWater } from "../art/Art";
import { whenText } from "../calendar";
import { rupees, shortDate } from "../format";
import { currentUserName } from "../identity";
import "./aangan.css";

// The courtyard: one look at the family's whole diary. Recent bahi-khata pages, the occasions
// coming up (buds) and the ones already honoured (blooms), Ally the parrot, and the two kalash
// that hold everything received and given. Every number here comes from the existing API.
export default function Aangan() {
  const navigate = useNavigate();
  const [families, setFamilies] = useState(null);
  const [events, setEvents] = useState([]);
  const [error, setError] = useState("");
  const [question, setQuestion] = useState("");

  useEffect(() => {
    getFamilies()
      .then(setFamilies)
      .catch((err) => setError(err.message));
    getEvents()
      .then((data) => setEvents(data.events))
      .catch(() => setEvents([])); // the garden is a nice-to-have; never block the courtyard
  }, []);

  const raw = currentUserName();
  const name = raw && raw !== "demo-user" ? raw : "";
  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

  const list = families ?? [];
  const received = list.reduce((sum, f) => sum + f.total_received, 0);
  const given = list.reduce((sum, f) => sum + f.total_given, 0);
  const owing = list.filter((f) => f.balance > 0);
  const toReturn = owing.reduce((sum, f) => sum + f.balance, 0);

  const coming = events.filter((e) => e.status === "upcoming" || e.status === "today");
  const honoured = events.filter((e) => e.status === "given").slice(-2);
  const garden = [...honoured, ...coming.slice(0, 6 - honoured.length)];

  const suggestions = list.length
    ? list.slice(0, 2).map((f) => `${f.display_name} ko kitna dena hai?`)
    : ["Sharma ji Rohini wale ko kitna dena hai?"];
  const askAlly = (q) => q.trim() && navigate("/ask", { state: { question: q.trim() } });

  return (
    <div className="aangan">
      <section className="aangan-hero">
        <span className="aangan-date">{today}</span>
        <h1 className="aangan-hello">{name ? `Ram Ram, ${name} ji` : "Ram Ram"}</h1>
        <p className="aangan-summary">
          {families
            ? `${list.length} ${list.length === 1 ? "family" : "families"} in your bahi-khata \u00B7 ${coming.length} ${coming.length === 1 ? "occasion" : "occasions"} coming up`
            : "Opening your diary..."}
        </p>
        <div className="aangan-actions">
          <Link to="/count" className="confirm-btn aangan-start">Start counting night</Link>
          <Link to="/live" className="link-btn">or count live, envelope by envelope {"\u203A"}</Link>
        </div>
        {error && <p className="error">{error}</p>}
      </section>

      <section className="garden" aria-labelledby="garden-title">
        <div className="panel-head">
          <h2 id="garden-title">Occasion garden</h2>
          <span className="panel-hi" lang="hi">{"\u0909\u0924\u094D\u0938\u0935-\u0935\u093E\u091F\u093F\u0915\u093E"}</span>
        </div>
        <p className="garden-key">Buds are occasions still to come. Blooms are the ones whose shagun is given.</p>
        <div className="garden-pond">
          {garden.length === 0 ? (
            <p className="garden-empty">
              No occasions planted yet. <Link to="/calendar">Add a wedding or a griha pravesh {"\u203A"}</Link>
            </p>
          ) : (
            <ul className="garden-row">
              {garden.map((e) => (
                <li key={e.event_id} className={`bloom ${e.status}`}>
                  <Link to="/calendar">
                    {e.status === "given" ? <Lotus className="bloom-art" /> : <LotusBud className="bloom-art bud" />}
                    <span className="bloom-title">{e.title}</span>
                    <span className="bloom-when">
                      {e.status === "given" ? "Shagun given" : whenText(e.days_until)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="garden-water" aria-hidden="true">
            <LotusPad className="garden-pad g1" />
            <LotusPad className="garden-pad g2" />
            <ScallopWater height={40} />
          </div>
        </div>
      </section>

      <section className="pages" aria-labelledby="pages-title">
        <div className="pages-sheet">
          <div className="panel-head">
            <h2 id="pages-title">Recent pages</h2>
            <span className="panel-hi" lang="hi">{"\u092C\u0939\u0940-\u0916\u093E\u0924\u093E"}</span>
          </div>
          <p className="pages-key">
            <span className="recv">+ received</span> <span className="gave">{"\u2212"} given</span>
          </p>
          {families && list.length === 0 && (
            <p className="muted">No pages yet. Start counting night to write the first one.</p>
          )}
          <ul className="pages-list">
            {list.slice(0, 5).map((f) => (
              <li key={f.family_id}>
                <Link to={`/families/${f.family_id}`}>
                  <span className="page-who">
                    <span className="page-name">{f.display_name}</span>
                    <span className="page-meta">
                      {[f.locality, shortDate(f.last_entry_at)].filter(Boolean).join(" \u00B7 ")}
                    </span>
                  </span>
                  <span className="page-amounts">
                    {f.total_received > 0 && <span className="recv">+{rupees(f.total_received)}</span>}
                    {f.total_given > 0 && <span className="gave">{"\u2212"}{rupees(f.total_given)}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {list.length > 5 && <Link className="link-btn" to="/ledger">Open the whole bahi-khata {"\u203A"}</Link>}
        </div>
      </section>

      <section className="ally" aria-labelledby="ally-title">
        <div className="ally-arch">
          <ArchShape />
          <Parrot className="ally-parrot" />
        </div>
        <div className="panel-head">
          <h2 id="ally-title">Ask Ally</h2>
          <span className="panel-hi" lang="hi">{"\u0924\u094B\u0924\u093E"}</span>
        </div>
        <p className="ally-line">Inke yahan kitna dena hai? Ally reads your bahi-khata and tells you.</p>
        <div className="ask-chips">
          {suggestions.map((q) => (
            <button key={q} type="button" onClick={() => askAlly(q)}>{q}</button>
          ))}
        </div>
        <form className="ally-form" onSubmit={(e) => { e.preventDefault(); askAlly(question); }}>
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Sunita bua ko kitna dena hai?"
            maxLength={500}
            aria-label="Ask Ally a question"
          />
          <button type="submit" disabled={!question.trim()}>Ask</button>
        </form>
      </section>

      <section className="lena-dena" aria-labelledby="lena-title">
        <div className="panel-head">
          <h2 id="lena-title">Lena-dena</h2>
          <span className="panel-hi" lang="hi">{"\u0932\u0947\u0928\u093E-\u0926\u0947\u0928\u093E"}</span>
        </div>
        <div className="pots">
          <div className="pot recv">
            <Kalash className="pot-art" />
            <span className="pot-label">Received</span>
            <span className="pot-value">{rupees(received)}</span>
          </div>
          <div className="pot gave">
            <Kalash className="pot-art" />
            <span className="pot-label">Given</span>
            <span className="pot-value">{rupees(given)}</span>
          </div>
        </div>
        <Divider />
        <Link to="/ledger" className="return-bar">
          <strong>{rupees(toReturn)}</strong> to return {"\u00B7"} {owing.length}{" "}
          {owing.length === 1 ? "family" : "families"} {"\u00B7"} see who {"\u2192"}
        </Link>
      </section>
    </div>
  );
}
