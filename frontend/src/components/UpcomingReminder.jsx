import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getEvents } from "../api";
import { whenText } from "../calendar";
import { rupees } from "../format";
import "../screens/calendar.css";

// Home-screen nudge: the next function whose shagun is due soon. Hidden when there is none.
export default function UpcomingReminder() {
  const [next, setNext] = useState(null);
  const [more, setMore] = useState(0);

  useEffect(() => {
    getEvents()
      .then(({ reminders }) => {
        setNext(reminders[0] || null);
        setMore(Math.max(reminders.length - 1, 0));
      })
      .catch(() => setNext(null)); // a reminder is a nice-to-have; never block the home screen
  }, []);

  if (!next) return null;
  return (
    <Link to="/calendar" className="banner cal-reminder">
      <span className="banner-tag">{"\uD83D\uDD14"} SHAGUN REMINDER</span>
      <h2 className="banner-title">
        {next.title}: {whenText(next.days_until).toLowerCase()}
      </h2>
      <p>
        {next.suggestion ? `Suggested shagun ${rupees(next.suggestion.amount)}. ` : "Keep the shagun ready. "}
        {more > 0 ? `${more} more coming up. ` : ""}Open calendar {"\u203A"}
      </p>
    </Link>
  );
}
