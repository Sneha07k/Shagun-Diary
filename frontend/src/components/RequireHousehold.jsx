import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { getMe } from "../api";

// Every app screen needs a household. A new user is sent to /household first.
export default function RequireHousehold() {
  const [state, setState] = useState("loading"); // loading | ok | none | signin | error
  const [error, setError] = useState("");

  useEffect(() => {
    getMe()
      .then((me) => setState(me.household ? "ok" : "none"))
      .catch((err) => {
        if (err.status === 401) return setState("signin");
        setError(err.message);
        setState("error");
      });
  }, []);

  if (state === "loading") return <p className="muted center-note">Loading...</p>;
  if (state === "none") return <Navigate to="/household" replace />;
  if (state === "signin") return <Navigate to="/login" replace />;
  if (state === "error") return <p className="error center-note">{error}</p>;
  return <Outlet />;
}