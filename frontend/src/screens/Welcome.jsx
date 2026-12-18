import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArchShape, BananaLeaf, Cloud, Hills, Kalash, Lotus, LotusBud, LotusPad, Parrot, ScallopWater, Toran } from "../art/Art";
import { Cow, Diya, Elephant, OpenBook, ShagunEnvelope } from "../components/landing/Art";
import PetalShower from "../components/landing/PetalShower";
import { currentUserId } from "../identity";
import { markWelcomeSeen } from "../welcome";
import "../art/art.css";
import "./welcome.css";

// The landing page, painted as a Phad scroll: a hero framed by a palace arch, then four
// chapters and an epilogue, each a different panel of the same story.

const DEVA_NAME = "\u0936\u0917\u0941\u0928 \u0921\u093E\u092F\u0930\u0940";
const SHUBH = "\u0936\u0941\u092D \u0935\u093F\u0935\u093E\u0939";
const REPO = "https://github.com/Sneha07k/Shagun-Diary";

function ChapterBand({ hi, en }) {
  return (
    <div className="lp-band" aria-hidden="true">
      <span className="lp-band-rule" />
      <span className="lp-band-label">
        <span lang="hi">{hi}</span>
        <span className="lp-band-dot">{"\u2766"}</span>
        <span>{en}</span>
      </span>
      <span className="lp-band-rule" />
    </div>
  );
}

const PANELS = [
  {
    n: "\u0967", hi: "\u092C\u094B\u0932\u094B", en: "Bolo", title: "Speak",
    text: "Read each envelope aloud, in Hindi, English or Hinglish. Say \u2018agla\u2019 for the next one.",
    demo: <p className="lp-said">&ldquo;Sharma ji Rohini wale, ikkis sau aur mithai&rdquo;</p>,
  },
  {
    n: "\u0968", hi: "\u0938\u092E\u091D\u094B", en: "Samjho", title: "Understand",
    text: "Names, places, relations and amounts said in words become a clean entry.",
    demo: (
      <p className="lp-tags">
        <span>Sharma</span><span>Rohini</span><span>{"\u20B9"}2,100</span><span>mithai</span>
      </p>
    ),
  },
  {
    n: "\u0969", hi: "\u092A\u0939\u091A\u093E\u0928\u094B", en: "Pehchaano", title: "Recognise",
    text: "It finds the family in your ledger, and asks you when two families look alike.",
    demo: (
      <p className="lp-match">
        <span className="on">Rakesh Sharma {"\u00B7"} Rohini</span>
        <span>Sunil Sharma {"\u00B7"} Dwarka</span>
      </p>
    ),
  },
  {
    n: "\u096A", hi: "\u0932\u093F\u0916\u094B", en: "Likho", title: "Write",
    text: "You check it once, and it is written in the shared bahi-khata for the whole family.",
    demo: <p className="lp-line"><span>Rakesh Sharma</span><b>+{"\u20B9"}2,100</b></p>,
  },
];

export default function Welcome() {
  const navigate = useNavigate();
  const [installEvent, setInstallEvent] = useState(null);
  const [tip, setTip] = useState(false);

  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault();
      setInstallEvent(e);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  function start() {
    markWelcomeSeen();
    navigate(currentUserId() ? "/aangan" : "/login");
  }

  async function install() {
    if (!installEvent) return setTip(true);
    installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
  }

  return (
    <div className="lp">
      <PetalShower />
      {/* ---------- Hero: the palace arch ---------- */}
      <header className="lp-hero">
        <div className="lp-scene" aria-hidden="true">
          <Cloud className="lp-cloud k1" />
          <Cloud className="lp-cloud k2" />
          <Cloud className="lp-cloud k3" />
          <Hills className="lp-hills" />
          <BananaLeaf className="lp-leaf left" />
          <BananaLeaf className="lp-leaf left back" />
          <BananaLeaf className="lp-leaf right" />
          <BananaLeaf className="lp-leaf right back" />
          <Elephant className="lp-elephant left" />
          <Elephant className="lp-elephant right" />
          <div className="lp-pond">
            <LotusPad className="lp-pad a" />
            <Lotus className="lp-lotus a" />
            <LotusBud className="lp-bud a" />
            <LotusPad className="lp-pad b" />
            <Lotus className="lp-lotus b" />
            <ScallopWater height={58} />
          </div>
        </div>

        <nav className="lp-nav">
          <span className="lp-brand">
            <Kalash className="lp-brand-mark" />
            <span>
              <span className="lp-brand-name">Shagun Diary</span>
              <span className="lp-brand-deva" lang="hi">{DEVA_NAME}</span>
            </span>
          </span>
          <span className="lp-links">
            <a href="#moment">The night</a>
            <a href="#manuscript">The bahi-khata</a>
            <a href="#scroll">How it works</a>
            <a href="#ally">Kitna dena hai?</a>
          </span>
          <button type="button" className="lp-btn small" onClick={start}>Enter</button>
        </nav>
        <Toran className="lp-toran" />

        <div className="lp-arch">
          <ArchShape className="lp-arch-outer" />
          <ArchShape className="lp-arch-inner" />
          <div className="lp-arch-body">
            <Lotus className="lp-arch-lotus" />
            <p className="lp-kicker">For India&apos;s wedding season</p>
            <h1>Shagun Diary</h1>
            <p className="lp-deva" lang="hi">{DEVA_NAME}</p>
            <p className="lp-tagline">Every envelope remembered. Every blessing returned.</p>
            <p className="lp-lead">
              Read the envelopes aloud on counting night. Each shagun lands in the right family&apos;s page, ready for the
              next &lsquo;kitna dena hai?&rsquo;
            </p>
            <div className="lp-cta">
              <button type="button" className="lp-btn" onClick={start}>Enter Your Diary</button>
              <a className="lp-btn ghost" href="#moment">Unroll the story {"\u2193"}</a>
            </div>
          </div>
        </div>
      </header>

      {/* ---------- Chapter I: counting night ---------- */}
      <section className="lp-chapter cream" id="moment">
        <ChapterBand hi={"\u0905\u0927\u094D\u092F\u093E\u092F \u0967"} en="Chapter I" />
        <div className="lp-wrap lp-two">
          <div>
            <h2>The night after the wedding, the real counting begins.</h2>
            <p>
              After the guests leave, the family sits on the floor around a pile of shagun envelopes. One person reads out
              &lsquo;Sharma ji Rohini wale, ikkis sau&rsquo;, and another writes it into a notebook. Envelope after envelope,
              often for hours.
            </p>
            <p>
              That notebook matters for years. Before every wedding they attend, someone asks the same question, and the
              answer depends on what that family gave them. Giving too little, or forgetting someone, causes real
              embarrassment.
            </p>
            <blockquote className="lp-quote">
              <span>&ldquo;Inke yahan kitna dena hai?&rdquo;</span>
              <small>How much do we give here?</small>
            </blockquote>
          </div>
          <figure className="lp-window" aria-hidden="true">
            <div className="lp-window-frame">
              <div className="lp-rug">
                <OpenBook className="lp-rug-book" />
                <ShagunEnvelope className="lp-env e1" />
                <ShagunEnvelope className="lp-env e2" />
                <ShagunEnvelope className="lp-env e3" />
                <ShagunEnvelope className="lp-env e4" />
                <Kalash className="lp-rug-kalash" />
                <Diya className="lp-rug-diya d1" />
                <Diya className="lp-rug-diya d2" />
              </div>
            </div>
          </figure>
        </div>
        <div className="lp-wrap lp-notes">
          {[
            ["Typing every name", "The shagun apps we found are manual diaries. You type every name and amount, one envelope at a time."],
            ["Duplicate families", "\u2018Sharma ji\u2019, \u2018Sharma Rohini\u2019 and \u2018Pinky ke sasural\u2019 end up as three entries for the same family."],
            ["Searching by hand", "Before the next wedding you scroll and search yourself, hoping you find the right family."],
          ].map(([title, text]) => (
            <article key={title} className="lp-note">
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ---------- Chapter II: the manuscript ---------- */}
      <section className="lp-chapter blush" id="manuscript">
        <ChapterBand hi={"\u0905\u0927\u094D\u092F\u093E\u092F \u0968"} en="Chapter II" />
        <div className="lp-wrap">
          <h2 className="lp-center">One manuscript for every family, kept for years.</h2>
          <p className="lp-center lp-sub">
            One shared bahi-khata per household, with what each family gave, what you gave back, and what you still owe.
          </p>
          <div className="lp-pages">
            <article className="lp-ledger">
              <header>
                <h3>Rakesh Sharma</h3>
                <span>Rohini {"\u00B7"} papa ke office wale</span>
              </header>
              <ol>
                <li><span>Neha ki shaadi, 2025</span><b className="recv">+{"\u20B9"}2,100</b></li>
                <li><span>Their griha pravesh, 2024</span><b className="gave">{"\u2212"}{"\u20B9"}1,100</b></li>
                <li><span>Diwali milan, 2023</span><b className="recv">+{"\u20B9"}501</b></li>
              </ol>
              <footer>Balance: return {"\u20B9"}1,501</footer>
            </article>
            <article className="lp-which">
              <h3>Which Sharma ji?</h3>
              <p className="lp-said">&ldquo;Sharma ji Rohini wale, dhai hazaar&rdquo;</p>
              <div className="lp-choice on">
                <strong>Rakesh Sharma {"\u00B7"} Rohini</strong>
                <small>{"\u2713"} same surname {"\u00B7"} {"\u2713"} same locality</small>
              </div>
              <div className="lp-choice">
                <strong>Sunita Sharma {"\u00B7"} Pitampura</strong>
                <small>{"\u2713"} same surname {"\u00B7"} different locality</small>
              </div>
              <p className="lp-small">When two families look alike, it asks you instead of guessing. It never makes a duplicate on its own.</p>
            </article>
          </div>
        </div>
      </section>

      {/* ---------- Chapter III: the Phad panels ---------- */}
      <section className="lp-chapter sage" id="scroll">
        <ChapterBand hi={"\u0905\u0927\u094D\u092F\u093E\u092F \u0969"} en="Chapter III" />
        <div className="lp-wrap">
          <h2 className="lp-center">Told panel by panel, like a Phad scroll.</h2>
          <ol className="lp-panels">
            {PANELS.map((p) => (
              <li key={p.en} className="lp-panel">
                <span className="lp-panel-n" lang="hi">{p.n}</span>
                <h3>
                  <span lang="hi">{p.hi}</span> {p.en}
                </h3>
                <p className="lp-panel-title">{p.title}</p>
                {p.demo}
                <p>{p.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- Chapter IV: Ally ---------- */}
      <section className="lp-chapter cream" id="ally">
        <ChapterBand hi={"\u0905\u0927\u094D\u092F\u093E\u092F \u096A"} en="Chapter IV" />
        <div className="lp-wrap lp-two">
          <figure className="lp-ally" aria-hidden="true">
            <ArchShape />
            <Parrot className="lp-ally-parrot" />
          </figure>
          <div>
            <h2>&lsquo;Inke yahan kitna dena hai?&rsquo;</h2>
            <p>
              Before every wedding, ask Ally the parrot in your own words. It reads your bahi-khata, suggests an amount and
              shows the entries behind it. When there is no history for a family, it says so instead of guessing.
            </p>
            <div className="lp-chat">
              <p className="q">Sharma ji Rohini wale ko kitna dena hai?</p>
              <p className="a">
                <b>{"\u20B9"}2,100</b> dena theek rahega. Rakesh Sharma ne last time {"\u20B9"}2,000 diya tha, rounded up to a
                shagun amount.
                <small>Based on 3 entries in your bahi-khata</small>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Epilogue ---------- */}
      <section className="lp-chapter lp-epilogue">
        <Toran className="lp-toran" />
        <ChapterBand hi={"\u0909\u092A\u0938\u0902\u0939\u093E\u0930"} en="Epilogue" />
        <div className="lp-wrap lp-center">
          <div className="lp-diyas" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => <Diya key={i} />)}
          </div>
          <h2>Begin your family&apos;s diary.</h2>
          <p className="lp-sub">This wedding season, let the notebook rest.</p>
          <div className="lp-cta">
            <button type="button" className="lp-btn" onClick={start}>Enter Your Diary</button>
            <button type="button" className="lp-btn ghost" onClick={install}>Add to Home Screen</button>
          </div>
          {tip && (
            <p className="lp-tip">
              On Android Chrome, open the browser menu and choose &lsquo;Add to Home screen&rsquo; or &lsquo;Install app&rsquo;.
            </p>
          )}
        </div>
        <div className="lp-cows" aria-hidden="true">
          <Cow className="lp-cow left" />
          <Cow className="lp-cow right" />
        </div>
        <ScallopWater height={46} className="lp-epi-water" />
      </section>

      <footer className="lp-footer">
        <span>
          Made for India&apos;s wedding season {"\u00B7"} <span lang="hi">{SHUBH}</span>
        </span>
        <a href={REPO} target="_blank" rel="noreferrer">Source on GitHub</a>
      </footer>
    </div>
  );
}
