import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { currentUserId } from "../identity";
import { markWelcomeSeen } from "../welcome";
import {
  Envelope,
  Icons,
  LandingDefs,
  Leaf,
  Lotus,
  LotusBud,
  LogoMark,
  MomentScene,
  PatternBackground,
  Sparkle,
  Swirl,
} from "../components/landing/Art";
import "./welcome.css";

const WAVE = [14, 26, 40, 22, 34, 44, 28, 18, 36, 24, 12, 20, 10, 16, 8];
const DEVA_NAME = "\u0936\u0917\u0941\u0928 \u0921\u093E\u092F\u0930\u0940";
const SHUBH = "\u0936\u0941\u092D \u0935\u093F\u0935\u093E\u0939";
const REPO = "https://github.com/Sneha07k/Shagun-Diary";

function Eyebrow({ children }) {
  return <span className="lp-eyebrow">{children}</span>;
}

function Ticks({ items }) {
  return (
    <ul className="lp-ticks">
      {items.map((t) => (
        <li key={t}>
          <span className="lp-tick">{"\u2713"}</span>
          {t}
        </li>
      ))}
    </ul>
  );
}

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
    navigate(currentUserId() ? "/" : "/login");
  }

  async function install() {
    if (!installEvent) return setTip(true);
    installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
  }

  return (
    <div className="lp">
      <LandingDefs />

      {/* ---------- Hero ---------- */}
      <section className="lp-hero">
        <div className="lp-blob" style={{ width: 520, height: 520, right: -120, top: -80, background: "#F7B2BD" }} />
        <div className="lp-blob" style={{ width: 420, height: 420, left: -160, top: 260, background: "#FFDB78", opacity: 0.35 }} />
        <div className="lp-wrap">
          <nav className="lp-nav">
            <div className="lp-brand">
              <LogoMark />
              <div>
                <span className="lp-brand-name">Shagun Diary</span>
                <span className="lp-brand-deva">{DEVA_NAME}</span>
              </div>
            </div>
            <div className="lp-links">
              <a href="#moment">The moment</a>
              <a href="#features">Features</a>
              <a href="#which">Which Sharma ji?</a>
              <a href="#kitna">Kitna dena hai?</a>
            </div>
            <button type="button" className="lp-btn dark" onClick={installEvent ? install : start}>
              {installEvent ? "Install the app" : "Open the app"}
            </button>
          </nav>

          <div className="lp-hero-grid">
            <div className="lp-hero-text">
              <Eyebrow>For India&apos;s wedding season</Eyebrow>
              <h1>
                Read the envelopes aloud. <em>We&apos;ll write the diary.</em>
              </h1>
              <p className="lp-lead">
                Shagun Diary turns counting night into a conversation. Speak each envelope in Hindi, English or Hinglish, and
                every shagun lands in the right family&apos;s ledger, ready for the next{" "}
                <span className="lp-gold-text">&lsquo;kitna dena hai?&rsquo;</span>
              </p>
              <div className="lp-cta-row">
                <button type="button" className="lp-btn primary" onClick={start}>
                  <Icons.Mic /> Start counting night
                </button>
                <a className="lp-btn ghost" href="#how">
                  See how it works {"\u2192"}
                </a>
              </div>
              <ul className="lp-meta">
                <li>Hindi {"\u00B7"} English {"\u00B7"} Hinglish</li>
                <li>Installable on your phone</li>
                <li>Shared by the household</li>
              </ul>
            </div>

            <div className="lp-hero-art">
              <Lotus size={420} className="lp-abs" style={{ right: -10, bottom: 10, opacity: 0.95 }} />
              <Lotus size={190} className="lp-abs" style={{ left: 0, bottom: 40 }} />
              <Lotus size={150} className="lp-abs" style={{ right: -40, top: 40 }} />
              <LotusBud size={46} className="lp-abs" style={{ left: 56, top: 60 }} />
              <Leaf size={150} rotate={-24} className="lp-abs" style={{ right: -30, bottom: 120 }} />
              <Leaf size={110} rotate={18} className="lp-abs" style={{ left: 10, bottom: 10 }} />
              <Sparkle size={26} className="lp-abs" style={{ left: 30, top: 200 }} />
              <Sparkle size={18} color="#FFDB78" className="lp-abs" style={{ right: 10, top: 330 }} />
              <Sparkle size={20} className="lp-abs" style={{ right: 60, bottom: 20 }} />

              <div className="lp-phone">
                <div className="lp-screen">
                  <div className="lp-status">
                    <span>9:41</span>
                    <span>{"\u25CF\u25CF\u25CF"}</span>
                  </div>
                  <div className="lp-screen-head">
                    <strong>Counting night</strong>
                    <span className="lp-pill rose">{"\u25CF"} LISTENING</span>
                  </div>
                  <div className="lp-subline">Aarav weds Isha {"\u00B7"} envelope 47 {"\u00B7"} {"\u20B9"}3,84,200 so far</div>
                  <div className="lp-said">
                    <span className="lp-tiny">YOU SAID</span>
                    Sharma ji Rohini wale, ikkis sau aur mithai
                  </div>
                  <div className="lp-entry">
                    <div className="lp-entry-top">
                      <span className="lp-amount">{"\u20B9"}2,100</span>
                      <span className="lp-pill green">{"\u2713"} Matched</span>
                    </div>
                    <dl>
                      <dt>Family</dt>
                      <dd>Sharma {"\u00B7"} Rohini</dd>
                      <dt>Also given</dt>
                      <dd>Mithai</dd>
                      <dt>Their history</dt>
                      <dd>3 entries since 2019</dd>
                    </dl>
                  </div>
                  <div className="lp-wave" aria-hidden="true">
                    {WAVE.map((h, i) => (
                      <span key={i} style={{ height: h, opacity: i > 9 ? 0.35 : 1 }} />
                    ))}
                  </div>
                  <div className="lp-mic">
                    <Icons.Mic />
                  </div>
                  <div className="lp-caption">Say &lsquo;agla&rsquo; for the next envelope</div>
                </div>
              </div>

              <Envelope width={150} className="lp-abs lp-tilt-left" style={{ left: -26, bottom: 90 }} />
              <div className="lp-understood lp-abs">
                <span className="lp-tiny">UNDERSTOOD</span>
                <div>ikkis sau {"\u2192"} {"\u20B9"}2,100</div>
                <div>Rohini wale {"\u2192"} locality</div>
                <div>aur mithai {"\u2192"} + sweets</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- The moment ---------- */}
      <section className="lp-section" id="moment">
        <div className="lp-wrap">
          <div className="lp-two">
            <div className="lp-col-text">
              <Eyebrow>The moment</Eyebrow>
              <h2>The night after the wedding, the real counting begins.</h2>
              <p>
                Winter is India&apos;s wedding season. After the guests leave, the family sits on the floor around a pile of shagun
                envelopes. One person reads out &lsquo;Sharma ji Rohini wale, ikkis sau&rsquo;, and another writes it into a
                notebook. Envelope after envelope, often for hours.
              </p>
              <p>
                That notebook matters for years. Before every wedding they attend, someone asks the same question, and the answer
                depends on what that family gave them. Giving too little, or forgetting someone, causes real embarrassment.
              </p>
              <blockquote className="lp-quote">
                <Lotus size={46} className="lp-quote-lotus" />
                <span>&ldquo;Inke yahan kitna dena hai?&rdquo;</span>
                <small>How much do we give here?</small>
              </blockquote>
            </div>
            <div className="lp-moment-art">
              <MomentScene className="lp-scene" />
              <Lotus size={120} className="lp-abs" style={{ right: 0, top: 20 }} />
              <Leaf size={100} rotate={20} className="lp-abs" style={{ left: 0, bottom: 0 }} />
              <Sparkle size={22} className="lp-abs" style={{ right: 130, top: 10 }} />
            </div>
          </div>

          <div className="lp-three">
            {[
              ["Typing every name", "The shagun apps we found are manual diaries. You type every name and amount, one envelope at a time."],
              ["Duplicate families", "\u2018Sharma ji\u2019, \u2018Sharma Rohini\u2019 and \u2018Pinky ke sasural\u2019 end up as three entries for the same family."],
              ["Searching by hand", "Before the next wedding you scroll and search yourself, hoping you find the right family."],
            ].map(([title, text]) => (
              <div className="lp-card lp-pain" key={title}>
                <span className="lp-x">{"\u2715"}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- What it does ---------- */}
      <section className="lp-section lp-blush" id="features">
        <div className="lp-blob" style={{ width: 460, height: 460, left: -140, top: 40, background: "#F7B2BD", opacity: 0.4 }} />
        <div className="lp-blob" style={{ width: 380, height: 380, right: -120, bottom: 20, background: "#FFDB78", opacity: 0.3 }} />
        <div className="lp-wrap" id="how">
          <div className="lp-center">
            <Eyebrow>What it does</Eyebrow>
            <h2>Made for how families actually talk</h2>
            <p className="lp-sub">
              Built for whoever keeps the family&apos;s lena-dena record, usually a parent, on counting night and before every wedding.
            </p>
          </div>
          <div className="lp-feat-grid">
            <div className="lp-card lp-feat dark lp-span2">
              <Lotus size={90} className="lp-feat-lotus" />
              <div className="lp-feat-icon"><Icons.Mic color="#FFDB78" /></div>
              <h3>Live counting</h3>
              <p>
                Read envelopes aloud in Hindi, English or Hinglish. Each one becomes an entry as you speak. Say{" "}
                <code>agla</code> to move to the next envelope.
              </p>
            </div>
            <div className="lp-card lp-feat gold lp-span2">
              <Lotus size={80} className="lp-feat-lotus" />
              <h3>Understands how families talk</h3>
              <p>
                <code>Sharma ji Rohini wale ikkis sau aur mithai</code> becomes surname Sharma, from Rohini, {"\u20B9"}2,100, plus
                sweets. It also handles Devanagari and amounts said in words.
              </p>
              <div className="lp-chips">
                <span>dhai hazaar</span>
                <span>Pinky ke sasural wale</span>
                <span>{"\u0936\u0930\u094D\u092E\u093E \u091C\u0940"}</span>
              </div>
            </div>
            {[
              [Icons.Search, "\u2018Which Sharma ji?\u2019", "Compares surname, locality and relation, and asks when two families look alike."],
              [Icons.Check, "Review in one tap", "Every entry is checked on a review screen before it is saved. Fix an amount on the card."],
              [Icons.Book, "Family ledger", "One shared ledger per household, with received, given and what you owe back."],
              [Icons.Chat, "\u2018Kitna dena hai?\u2019", "Ask in your own words and get a suggested amount, with the entries behind it."],
            ].map(([Icon, title, text]) => (
              <div className="lp-card lp-feat" key={title}>
                <div className="lp-feat-icon"><Icon /></div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
            <div className="lp-card lp-feat lp-wide">
              <div className="lp-feat-icon"><Icons.Phone /></div>
              <div className="lp-wide-text">
                <h3>Installable, mobile-first</h3>
                <p>A web app (PWA) you add to your home screen, with an on-screen Hindi keyboard for typing names.</p>
              </div>
              <div className="lp-keys" aria-hidden="true">
                {["\u0915", "\u0916", "\u0917", "\u0936", "\u0921"].map((k) => (
                  <span key={k}>{k}</span>
                ))}
                <span className="rose">{"\u20B9"}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Demo A ---------- */}
      <section className="lp-section" id="which">
        <div className="lp-wrap lp-two">
          <div className="lp-col-text">
            <Eyebrow>Which Sharma ji?</Eyebrow>
            <h2>It asks when it isn&apos;t sure, instead of guessing.</h2>
            <p>
              Shagun Diary compares surname, locality and relation against your ledger and shows the closest families, with the
              reasons. When two families look alike it won&apos;t pick for you. You choose, and every answer teaches it.
            </p>
            <Ticks
              items={[
                "Reasons shown for every match",
                "Fix the amount right on the card",
                "Creates a new family only when you say so, so no duplicates",
              ]}
            />
          </div>
          <div className="lp-panel">
            <div className="lp-panel-head">
              <strong>Review envelope 52</strong>
              <span className="lp-pill gold">Needs a look</span>
            </div>
            <div className="lp-said wide">
              <span className="lp-tiny">YOU SAID</span>
              Sharma ji Rohini wale, dhai hazaar <b>{"\u20B9"}2,500</b>
            </div>
            <div className="lp-option selected">
              <span className="lp-radio on" />
              <div>
                <strong>Rakesh Sharma {"\u00B7"} Rohini, Delhi</strong>
                <small>Gave {"\u20B9"}2,100 at Neha&apos;s wedding, 2025</small>
                <div className="lp-chips sm">
                  <span className="ok">{"\u2713"} same surname</span>
                  <span className="ok">{"\u2713"} same locality (Rohini)</span>
                </div>
              </div>
            </div>
            <div className="lp-option">
              <span className="lp-radio" />
              <div>
                <strong>Sunita Sharma {"\u00B7"} Pitampura, Delhi</strong>
                <div className="lp-chips sm">
                  <span className="ok">{"\u2713"} same surname</span>
                  <span className="grey">different locality</span>
                </div>
              </div>
            </div>
            <div className="lp-option dashed">+ Add as a new family</div>
            <div className="lp-panel-actions">
              <button type="button" className="lp-btn soft" tabIndex={-1}>Edit amount</button>
              <button type="button" className="lp-btn primary" tabIndex={-1}>Confirm {"\u00B7"} agla {"\u2192"}</button>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Demo B ---------- */}
      <section className="lp-section lp-blush-soft" id="kitna">
        <div className="lp-wrap lp-two reverse">
          <div className="lp-panel chat">
            <div className="lp-panel-head">
              <strong>Kitna dena hai?</strong>
              <small>from your ledger</small>
            </div>
            <div className="lp-bubble user">Sharma ji Rohini wale ko kitna dena hai?</div>
            <div className="lp-bubble bot">
              {"\u20B9"}2,100 dena theek rahega. Rakesh Sharma ne last time {"\u20B9"}2,000 diya tha (Nov 2025), rounded up to a shagun
              amount.
              <div className="lp-suggest">Suggested: {"\u20B9"}2,100</div>
              <small>Based on 3 entries in your ledger:</small>
              <div className="lp-source"><span>Received {"\u00B7"} Nov 2025 {"\u00B7"} mithai</span><b>{"\u20B9"}2,000</b></div>
              <div className="lp-source"><span>Given {"\u00B7"} Jan 2025</span><b>{"\u20B9"}2,100</b></div>
              <div className="lp-source"><span>Received {"\u00B7"} Feb 2024</span><b>{"\u20B9"}1,100</b></div>
            </div>
            <div className="lp-input">
              <span>Ask in Hinglish, Hindi or English{"\u2026"}</span>
              <span className="lp-mini-mic"><Icons.Mic /></span>
            </div>
          </div>
          <div className="lp-col-text">
            <Eyebrow>Kitna dena hai?</Eyebrow>
            <h2>Ask the question the whole family asks. Get the answer with receipts.</h2>
            <p>
              Before every wedding, ask in your own words. The assistant reads your ledger, suggests an amount, and shows the
              entries behind it. When there is no history for a family, it says so instead of guessing.
            </p>
            <Ticks
              items={[
                "Answers from your records, not guesses",
                "Every answer shows its sources",
                "The whole household sees the same ledger",
              ]}
            />
          </div>
        </div>
      </section>

      {/* ---------- Closing band ---------- */}
      <section className="lp-section lp-last">
        <div className="lp-wrap">
          <div className="lp-band">
            <PatternBackground className="lp-pattern" />
            <div className="lp-arch">
              <LotusBud size={44} className="lp-arch-bud" />
              <h2>This wedding season, let the notebook rest.</h2>
              <p>Speak the envelopes. Shagun Diary keeps the lena-dena, for years.</p>
              <div className="lp-cta-row center">
                <button type="button" className="lp-btn primary" onClick={start}>
                  <Icons.Mic /> Start counting night
                </button>
                <button type="button" className="lp-btn ghost" onClick={install}>
                  Add to home screen
                </button>
              </div>
              {tip && (
                <p className="lp-tip">
                  On Android Chrome, open the browser menu and choose &lsquo;Add to Home screen&rsquo; or &lsquo;Install app&rsquo;.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Footer ---------- */}
      <footer className="lp-footer">
        <div className="lp-wrap lp-footer-row">
          <div className="lp-brand">
            <LogoMark size={28} />
            <span className="lp-brand-name small">Shagun Diary</span>
          </div>
          <span className="lp-footer-mid">
            Made for India&apos;s wedding season {"\u00B7"} <span className="lp-deva-gold">{SHUBH}</span>
          </span>
          <a href={REPO} target="_blank" rel="noreferrer">Source on GitHub</a>
        </div>
        <p className="lp-fine">Screens on this page show sample data. Built for Winter Hacks 2026.</p>
        <Swirl className="lp-swirl" />
      </footer>
    </div>
  );
}
