import { Link } from "react-router-dom";
import Scene from "../components/Scene";

export default function NotFound() {
  return (
    <Scene>
      <h2 className="page-title">Page not found</h2>
      <p className="muted">That address does not exist.</p>
      <Link className="link-btn" to="/aangan">Back to the Aangan</Link>
    </Scene>
  );
}