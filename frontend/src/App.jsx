import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import RequireHousehold from "./components/RequireHousehold";
import Login from "./screens/Login";
import Welcome from "./screens/Welcome";
import Household from "./screens/Household";
import HouseholdInfo from "./screens/HouseholdInfo";
import NotFound from "./screens/NotFound";
import Record from "./screens/Record";
import Aangan from "./screens/Aangan";
import Review from "./screens/Review";
import Ledger from "./screens/Ledger";
import Calendar from "./screens/Calendar";
import FamilyDetail from "./screens/FamilyDetail";
import LiveCounting from "./features/live/LiveCounting";
import Ask from "./features/ask/Ask";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Welcome />} />
      <Route path="/welcome" element={<Welcome />} />
      <Route path="/login" element={<Login />} />
      <Route path="/household" element={<Household />} />
      <Route element={<RequireHousehold />}>
        <Route element={<Layout />}>
          <Route path="/aangan" element={<Aangan />} />
          <Route path="/count" element={<Record />} />
          <Route path="/live" element={<LiveCounting />} />
          <Route path="/ask" element={<Ask />} />
          <Route path="/review/:sessionId" element={<Review />} />
          <Route path="/ledger" element={<Ledger />} />
          <Route path="/calendar" element={<Calendar />} />
          <Route path="/families/:id" element={<FamilyDetail />} />
          <Route path="/household-info" element={<HouseholdInfo />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}