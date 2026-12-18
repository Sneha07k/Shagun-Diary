import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  createEvent,
  deleteEvent,
  downloadEventCalendar,
  getEvents,
  getFamilies,
  markEventGiven,
  updateEvent,
} from "../api";
import { KINDS, whenText } from "../calendar";
import { rupees } from "../format";
import "./calendar.css";

const REMIND_CHOICES = [
  { days: 7, label: "1 week before" },
  { days: 3, label: "3 days before" },
  { days: 1, label: "1 day before" },
  { days: 0, label: "On the day" },
];
const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

const pad = (n) => String(n).padStart(2, "0");
const isoOf = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
const todayIso = () => {
  const now = new Date();
  return isoOf(now.getFullYear(), now.getMonth(), now.getDate());
};

function dateText(iso, time) {
  const d = new Date(iso + "T00:00:00").toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  if (!time) return d;
  const [h, m] = time.split(":").map(Number);
  const t = new Date(2000, 0, 1, h, m).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
  return `${d} \u00B7 ${t}`;
}

const emptyForm = (date) => ({
  title: "",
  date: date || todayIso(),
  time: "",
  kind: "wedding",
  family_id: "",
  location: "",
  notes: "",
  remind_days: [7, 1],
});

// ---------------------------------------------------------------- month grid

function MonthGrid({ month, events, selected, onSelect, onMonth }) {
  const year = month.getFullYear();
  const m = month.getMonth();
  const first = new Date(year, m, 1).getDay();
  const days = new Date(year, m + 1, 0).getDate();
  const today = todayIso();
  const byDay = {};
  for (const e of events) (byDay[e.date] ||= []).push(e);

  const cells = [];
  for (let i = 0; i < first; i++) cells.push(<span key={`b${i}`} />);
  for (let d = 1; d <= days; d++) {
    const iso = isoOf(year, m, d);
    const list = byDay[iso] || [];
    const tone = list.some((e) => e.remind) ? "soon" : list.some((e) => e.status !== "given") ? "has" : list.length ? "done" : "";
    cells.push(
      <button
        type="button"
        key={iso}
        className={`cal-day ${iso === today ? "today" : ""} ${iso === selected ? "selected" : ""}`}
        onClick={() => onSelect(iso === selected ? null : iso)}
        aria-label={`${d}${list.length ? `, ${list.length} event${list.length > 1 ? "s" : ""}` : ""}`}
      >
        {d}
        {tone && <span className={`cal-dot ${tone}`} />}
      </button>,
    );
  }

  return (
    <div className="cal">
      <div className="cal-head">
        <button type="button" className="cal-nav" onClick={() => onMonth(-1)} aria-label="Previous month">
          {"\u2039"}
        </button>
        <span className="cal-title">{month.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</span>
        <button type="button" className="cal-nav" onClick={() => onMonth(1)} aria-label="Next month">
          {"\u203A"}
        </button>
      </div>
      <div className="cal-grid">
        {WEEKDAYS.map((w, i) => (
          <span key={i} className="cal-weekday">
            {w}
          </span>
        ))}
        {cells}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- add / edit form

function EventForm({ initial, families, busy, onSave, onCancel, isEdit }) {
  const [f, setF] = useState(initial);
  const set = (key) => (e) => setF({ ...f, [key]: e.target.value });
  const toggleRemind = (days) =>
    setF({
      ...f,
      remind_days: f.remind_days.includes(days) ? f.remind_days.filter((d) => d !== days) : [...f.remind_days, days],
    });

  function submit(e) {
    e.preventDefault();
    onSave({
      title: f.title,
      date: f.date,
      kind: f.kind,
      time: f.time || null,
      family_id: f.family_id || null,
      location: f.location || null,
      notes: f.notes || null,
      remind_days: [...f.remind_days].sort((a, b) => b - a),
    });
  }

  return (
    <form className="entry cal-form" onSubmit={submit}>
      <h3 className="section-title serif">{isEdit ? "Edit function" : "Add a function"}</h3>
      <label className="cal-label">
        What is it?
        <input className="text-input" required maxLength={100} value={f.title} onChange={set("title")}
               placeholder="Sharma ji ki beti ki shaadi" />
      </label>
      <div className="cal-row">
        <label className="cal-label">
          Date
          <input className="text-input" type="date" required value={f.date} onChange={set("date")} />
        </label>
        <label className="cal-label">
          Time (optional)
          <input className="text-input" type="time" value={f.time} onChange={set("time")} />
        </label>
      </div>
      <label className="cal-label">
        Type
        <select className="text-input" value={f.kind} onChange={set("kind")}>
          {Object.entries(KINDS).map(([key, k]) => (
            <option key={key} value={key}>
              {k.icon} {k.label}
            </option>
          ))}
        </select>
      </label>
      <label className="cal-label">
        Whose function? (for the shagun suggestion)
        <select className="text-input" value={f.family_id} onChange={set("family_id")}>
          <option value="">Not in our ledger / not sure</option>
          {families.map((fam) => (
            <option key={fam.family_id} value={fam.family_id}>
              {fam.display_name}
              {fam.locality ? `, ${fam.locality}` : ""}
            </option>
          ))}
        </select>
      </label>
      <label className="cal-label">
        Where (optional)
        <input className="text-input" maxLength={100} value={f.location} onChange={set("location")}
               placeholder="Rohini, Delhi" />
      </label>
      <label className="cal-label">
        Notes (optional)
        <textarea className="text-input" rows={2} maxLength={500} value={f.notes} onChange={set("notes")}
                  placeholder="Lehenga ka shagun alag" />
      </label>
      <p className="cal-label">Remind us</p>
      <div className="pills">
        {REMIND_CHOICES.map((r) => (
          <button type="button" key={r.days} className={`pill ${f.remind_days.includes(r.days) ? "active" : ""}`}
                  onClick={() => toggleRemind(r.days)} aria-pressed={f.remind_days.includes(r.days)}>
            {r.label}
          </button>
        ))}
      </div>
      <div className="edit-row">
        <button className="mini-btn" disabled={busy}>
          {busy ? "Saving..." : "Save"}
        </button>
        <button type="button" className="mini-btn ghost" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------- one event

function EventCard({ event, onEdit, onChanged, onDeleted, setError }) {
  const [giving, setGiving] = useState(false);
  const [amount, setAmount] = useState(String(event.suggestion?.amount || ""));
  const [busy, setBusy] = useState(false);
  const kind = KINDS[event.kind] || KINDS.other;

  async function run(action) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const saveGiven = () =>
    run(async () => {
      const value = Number(amount);
      if (!Number.isInteger(value) || value <= 0) throw new Error("Enter the amount in whole rupees.");
      const { event: updated } = await markEventGiven(event.event_id, value);
      setGiving(false);
      onChanged(updated);
    });

  const remove = () =>
    run(async () => {
      if (!window.confirm(`Delete "${event.title}"?`)) return;
      await deleteEvent(event.event_id);
      onDeleted(event.event_id);
    });

  return (
    <div className={`entry cal-event ${event.remind ? "soon" : ""} ${event.status}`}>
      <div className="entry-head">
        <span className="entry-who">
          <span className="cal-icon" aria-hidden="true">{kind.icon}</span> {event.title}
        </span>
        <span className={`chip ${event.remind ? "return" : event.status === "given" ? "settled" : "ahead"}`}>
          {event.status === "given" ? "Done" : whenText(event.days_until)}
        </span>
      </div>
      <div className="entry-meta">
        {[dateText(event.date, event.time), event.location, kind.label].filter(Boolean).join(" \u00B7 ")}
      </div>

      {event.family && (
        <p className="cal-family">
          For <Link to={`/families/${event.family.family_id}`}>{event.family.display_name}</Link>
          {event.family.locality ? `, ${event.family.locality}` : ""}
        </p>
      )}
      {event.notes && <p className="muted">{event.notes}</p>}

      {event.given ? (
        <p className="cal-given">
          <span className="badge ok">Shagun given</span> {rupees(event.given.amount)}, added to the ledger
        </p>
      ) : event.suggestion ? (
        <div className="cal-suggest">
          <span className="stat-label">Suggested shagun</span>
          <span className="cal-suggest-amount">{rupees(event.suggestion.amount)}</span>
          <span className="muted">They gave us {rupees(event.suggestion.last_received)} last time.</span>
        </div>
      ) : event.family ? (
        <p className="muted">No shagun from them in the ledger yet, so no suggestion.</p>
      ) : null}

      {giving && (
        <div className="edit-row">
          <input className="text-input amount-input" inputMode="numeric" value={amount} autoFocus
                 onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ""))} aria-label="Amount given" />
          <button type="button" className="mini-btn" onClick={saveGiven} disabled={busy}>Save</button>
          <button type="button" className="mini-btn ghost" onClick={() => setGiving(false)} disabled={busy}>
            Cancel
          </button>
        </div>
      )}

      <div className="cal-actions">
        {!event.given && !giving && event.family && (
          <button type="button" className="mini-btn" onClick={() => setGiving(true)} disabled={busy}>
            Shagun given
          </button>
        )}
        {event.status !== "past" && (
          <button type="button" className="mini-btn ghost" disabled={busy}
                  onClick={() => run(() => downloadEventCalendar(event.event_id))}>
            Add to phone calendar
          </button>
        )}
        <button type="button" className="link-btn" onClick={() => onEdit(event)} disabled={busy}>Edit</button>
        <button type="button" className="link-btn" onClick={remove} disabled={busy}>Delete</button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- screen

export default function Calendar() {
  const [data, setData] = useState(null);
  const [families, setFamilies] = useState([]);
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(null); // null | { initial, editId }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showPast, setShowPast] = useState(false);

  const load = () =>
    getEvents()
      .then(setData)
      .catch((err) => setError(err.message));

  useEffect(() => {
    load();
    getFamilies()
      .then(setFamilies)
      .catch(() => setFamilies([]));
  }, []);

  const events = useMemo(() => data?.events ?? [], [data]);
  const shown = selected ? events.filter((e) => e.date === selected) : events;
  const upcoming = shown.filter((e) => e.status === "upcoming" || e.status === "today");
  const done = shown.filter((e) => e.status === "past" || e.status === "given");

  const replace = (updated) =>
    setData((d) => {
      const list = d.events.map((e) => (e.event_id === updated.event_id ? updated : e));
      return { events: list, reminders: list.filter((e) => e.remind) };
    });
  const removeLocal = (id) =>
    setData((d) => {
      const list = d.events.filter((e) => e.event_id !== id);
      return { events: list, reminders: list.filter((e) => e.remind) };
    });

  async function save(fields) {
    setBusy(true);
    setError("");
    try {
      if (form.editId) await updateEvent(form.editId, fields);
      else await createEvent(fields);
      setForm(null);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const edit = (e) => {
    setForm({
      editId: e.event_id,
      initial: {
        title: e.title,
        date: e.date,
        time: e.time || "",
        kind: e.kind,
        family_id: e.family_id || "",
        location: e.location || "",
        notes: e.notes || "",
        remind_days: e.remind_days || [7, 1],
      },
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const moveMonth = (step) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + step, 1));

  if (!data && !error) return <p className="muted">Loading...</p>;

  return (
    <div>
      <h2 className="page-title">Calendar</h2>
      <p className="muted">Functions coming up, and the shagun for each. We remind you before the day.</p>

      {data?.reminders?.length > 0 && !selected && (
        <div className="banner cal-banner">
          <span className="banner-tag">COMING UP</span>
          {data.reminders.map((e) => (
            <p key={e.event_id} className="cal-banner-line">
              <strong>{e.title}</strong> {"\u2014"} {whenText(e.days_until).toLowerCase()}
              {e.suggestion ? `. Shagun: ${rupees(e.suggestion.amount)}` : ""}
            </p>
          ))}
        </div>
      )}

      {form ? (
        <EventForm key={form.editId || "new"} initial={form.initial} families={families} busy={busy}
                   isEdit={Boolean(form.editId)} onSave={save} onCancel={() => setForm(null)} />
      ) : (
        <button type="button" className="confirm-btn" onClick={() => setForm({ initial: emptyForm(selected) })}>
          + Add a function{selected ? ` on ${new Date(selected + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : ""}
        </button>
      )}
      {error && <p className="error">{error}</p>}

      <MonthGrid month={month} events={events} selected={selected} onSelect={setSelected} onMonth={moveMonth} />

      {selected && (
        <button type="button" className="link-btn" onClick={() => setSelected(null)}>
          Show all dates
        </button>
      )}

      <h3 className="section-title">{selected ? "On this day" : "Coming up"}</h3>
      {upcoming.length === 0 && (
        <p className="muted">{selected ? "Nothing on this day." : "No functions coming up. Add one above."}</p>
      )}
      {upcoming.map((e) => (
        <EventCard key={e.event_id} event={e} onEdit={edit} onChanged={replace} onDeleted={removeLocal}
                   setError={setError} />
      ))}

      {done.length > 0 && (
        <>
          <button type="button" className="link-btn" onClick={() => setShowPast(!showPast)}>
            {showPast ? "Hide" : "Show"} past and done ({done.length})
          </button>
          {showPast &&
            [...done].reverse().map((e) => (
              <EventCard key={e.event_id} event={e} onEdit={edit} onChanged={replace} onDeleted={removeLocal}
                         setError={setError} />
            ))}
        </>
      )}
    </div>
  );
}
