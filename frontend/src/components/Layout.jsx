import { NavLink, Outlet } from "react-router-dom";

export default function Layout() {
  return (
    <div className="app">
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