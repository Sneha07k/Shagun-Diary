import { Link, NavLink, Outlet } from "react-router-dom";
import { useMe } from "../me";

export default function Layout() {
  const me = useMe();
  return (
    <div className="app">
      <header className="app-header">
        <span className="app-title">Shagun Diary</span>
        <Link to="/household-info" className="household-link">
          {me?.household?.name} {"\u203A"}
        </Link>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
      <nav className="bottom-nav">
        <NavLink to="/" end>Record</NavLink>
        <NavLink to="/live">Live</NavLink>
        <NavLink to="/ask">Ask</NavLink>
        <NavLink to="/ledger">Ledger</NavLink>
      </nav>
    </div>
  );
}