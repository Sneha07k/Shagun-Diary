import { ArchShape, Kalash, Lotus, Roofline, Toran, World } from "../art/Art";
import "../art/art.css";

// The painted setting for screens outside the haveli (choosing who you are, joining a
// household, a wrong address): the same world, with the page held inside one tall arch.
export default function Scene({ children }) {
  return (
    <div className="app scene">
      <World />
      <header className="haveli scene-head">
        <Roofline />
        <div className="haveli-band">
          <span className="brand">
            <Kalash className="brand-mark" />
            <span>
              <span className="app-title">Shagun Diary</span>
              <span className="app-sub">{"\u0936\u0917\u0941\u0928 \u0921\u093E\u092F\u0930\u0940"}</span>
            </span>
          </span>
        </div>
        <Toran />
      </header>
      <main className="app-main">
        <div className="arch-panel">
          <div className="arch-panel-cap">
            <ArchShape />
            <Lotus className="arch-panel-lotus" />
          </div>
          <div className="arch-panel-body">{children}</div>
        </div>
      </main>
    </div>
  );
}
