import { Link, NavLink, Outlet } from "react-router-dom";
import { useMe } from "../me";

function Icon({ children }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {children}
    </svg>
  );
}

export default function Layout() {
  const me = useMe();
  return (
    <div className="app">
      <header className="app-header">
        <div className="brand">
          <span className="logo" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M12 2.5c2.2 3 3.2 4.6 3.2 6.6a3.2 3.2 0 0 1-6.4 0c0-2 1-3.6 3.2-6.6z" fill="#e8742a" />
              <path d="M3.5 13.5h17a8.5 8.5 0 0 1-17 0z" fill="#8a5a47" />
            </svg>
          </span>
          <div>
            <span className="app-title">Shagun Diary</span>
            <span className="app-sub">{"\u0936\u0917\u0941\u0928 \u0921\u093E\u092F\u0930\u0940"}</span>
          </div>
        </div>
        <Link to="/household-info" className="household-link">
          {me?.household?.name} {"\u203A"}
        </Link>
      </header>
      <div className="garland" aria-hidden="true" />
      <main className="app-main">
        <Outlet />
      </main>
      <nav className="bottom-nav">
        <NavLink to="/" end>
          <Icon>
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="M3 7l9 6 9-6" />
          </Icon>
          Record
        </NavLink>
        <NavLink to="/live">
          <Icon>
            <rect x="9" y="3" width="6" height="11" rx="3" />
            <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
          </Icon>
          Live
        </NavLink>
        <NavLink to="/ask">
          <Icon>
            <path d="M4 5h16v11H9l-5 4z" />
          </Icon>
          Ask
        </NavLink>
        <NavLink to="/ledger">
          <Icon>
            <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" />
            <path d="M5 17a3 3 0 0 1 3-3h11" />
          </Icon>
          Ledger
        </NavLink>
        <NavLink to="/calendar">
          <Icon>
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path d="M3 10h18M8 3v4M16 3v4" />
          </Icon>
          Calendar
        </NavLink>
      </nav>
    </div>
  );
}