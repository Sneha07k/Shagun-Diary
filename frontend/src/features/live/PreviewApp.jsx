// Dev preview of the live and ask screens before they are wired into the app's routes.
import { useState } from "react";
import Ask from "../ask/Ask";
import LiveCounting from "./LiveCounting";

export default function PreviewApp() {
  const [tab, setTab] = useState(window.location.hash === "#ask" ? "ask" : "live");
  return (
    <div className="app">
      <main className="app-main">{tab === "live" ? <LiveCounting /> : <Ask />}</main>
      <nav className="bottom-nav">
        <a href="#live" className={tab === "live" ? "active" : ""} onClick={() => setTab("live")}>Live</a>
        <a href="#ask" className={tab === "ask" ? "active" : ""} onClick={() => setTab("ask")}>Ask</a>
      </nav>
    </div>
  );
}
