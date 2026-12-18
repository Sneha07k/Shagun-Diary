import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { ArchShape, Divider, Kalash, Roofline, Toran, World } from "../art/Art";
import { useMe } from "../me";
import "../art/art.css";

function Icon({ children }) {
  return (
    <svg className="tab-icon" viewBox="0 0 24 24" aria-hidden="true">
      {children}
    </svg>
  );
}

// The haveli's doors. `short` is the label under the icon on phones.
const TABS = [
  {
    to: "/aangan", en: "Aangan", short: "Aangan", hi: "\u0906\u0901\u0917\u0928",
    icon: (
      <>
        <path d="M4 21V11a8 8 0 0 1 16 0v10" />
        <path d="M12 21v-6M9 21h6M12 15c-2.2-1-3-3-2-5.2 2 1 2.4 3 2 5.2zM12 15c2.2-1 3-3 2-5.2-2 1-2.4 3-2 5.2z" />
      </>
    ),
  },
  {
    to: "/count", en: "Counting Night", short: "Count", hi: "\u0917\u093F\u0928\u0924\u0940",
    icon: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M3 7l9 6 9-6" />
      </>
    ),
  },
  {
    to: "/live", en: "Live", short: "Live", hi: "\u0932\u093E\u0907\u0935",
    icon: (
      <>
        <rect x="9" y="3" width="6" height="11" rx="3" />
        <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
      </>
    ),
  },
  {
    to: "/ledger", en: "Bahi-khata", short: "Bahi-khata", hi: "\u092C\u0939\u0940-\u0916\u093E\u0924\u093E",
    icon: (
      <>
        <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" />
        <path d="M5 17a3 3 0 0 1 3-3h11M9 8h6M9 11h4" />
      </>
    ),
  },
  {
    to: "/calendar", en: "Occasions", short: "Utsav", hi: "\u0909\u0924\u094D\u0938\u0935",
    icon: (
      <>
        <path d="M3.5 14h17a8.5 6 0 0 1-17 0z" />
        <path d="M12 3c2 3 3 4.6 3 6.2a3 3 0 0 1-6 0C9 7.6 10 6 12 3z" />
      </>
    ),
  },
  {
    to: "/ask", en: "Ask Ally", short: "Ally", hi: "\u0924\u094B\u0924\u093E",
    icon: (
      <>
        <path d="M15 4a6 6 0 0 0-6 6v3.5L5 20h7a6 6 0 0 0 6-6V8" />
        <path d="M15 4c2.8 0 5 2 5 4.5h-3.2" />
        <circle cx="14.2" cy="8" r="0.9" />
      </>
    ),
  },
];

// The heading painted over each page: which part of the haveli you are in.
const CHAPTERS = [
  ["/count", "Counting Night", "\u0917\u093F\u0928\u0924\u0940"],
  ["/review", "Counting Night", "\u0917\u093F\u0928\u0924\u0940"],
  ["/live", "Live counting", "\u0932\u093E\u0907\u0935 \u0917\u093F\u0928\u0924\u0940"],
  ["/ledger", "Bahi-khata", "\u092C\u0939\u0940-\u0916\u093E\u0924\u093E"],
  ["/families", "Bahi-khata", "\u092C\u0939\u0940-\u0916\u093E\u0924\u093E"],
  ["/calendar", "Occasions", "\u0909\u0924\u094D\u0938\u0935"],
  ["/ask", "Ask Ally", "\u0924\u094B\u0924\u093E"],
  ["/household-info", "Household", "\u092A\u0930\u093F\u0935\u093E\u0930"],
];

export default function Layout() {
  const me = useMe();
  const { pathname } = useLocation();
  const home = pathname === "/aangan";
  const chapter = CHAPTERS.find(([prefix]) => pathname.startsWith(prefix));

  return (
    <div className="app haveli-app">
      <World />
      <header className="haveli">
        <Roofline />
        <div className="haveli-band">
          <Link to="/aangan" className="brand">
            <Kalash className="brand-mark" />
            <span>
              <span className="app-title">Shagun Diary</span>
              <span className="app-sub">{"\u0936\u0917\u0941\u0928 \u0921\u093E\u092F\u0930\u0940"}</span>
            </span>
          </Link>
          <Link to="/household-info" className="household-link">
            {me?.household?.name} {"\u203A"}
          </Link>
        </div>
        <Toran />
      </header>

      <nav className="arch-nav" aria-label="Main">
        {TABS.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end} className="arch-tab">
            <ArchShape />
            <Icon>{t.icon}</Icon>
            <span className="tab-en">
              <span className="tab-short">{t.short}</span>
              <span className="tab-full">{t.en}</span>
            </span>
            <span className="tab-hi" lang="hi">{t.hi}</span>
          </NavLink>
        ))}
      </nav>

      <main className={`app-main ${home ? "wide" : ""}`}>
        {home ? (
          <Outlet />
        ) : (
          <div className="folio">
            {chapter && (
              <div className="folio-head">
                <span className="folio-hi" lang="hi">{chapter[2]}</span>
                <Divider label={chapter[1]} />
              </div>
            )}
            <Outlet />
          </div>
        )}
      </main>
    </div>
  );
}
