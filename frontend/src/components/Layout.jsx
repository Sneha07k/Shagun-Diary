import { NavLink, Outlet } from "react-router-dom";

export default function Layout() {
  return (
    <div className="app">
      <main className="app-main">
        <Outlet />
      </main>
      <nav className="bottom-nav">
        <NavLink to="/" end>Record</NavLink>
        <NavLink to="/ledger">Ledger</NavLink>
      </nav>
    </div>
  );
}