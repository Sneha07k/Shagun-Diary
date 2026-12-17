import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="app">
      <main className="app-main">
        <h2 className="page-title">Page not found</h2>
        <p className="muted">That address does not exist.</p>
        <Link className="link-btn" to="/">Back to Record</Link>
      </main>
    </div>
  );
}