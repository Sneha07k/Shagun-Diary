import { useEffect, useState } from "react";

// A welcome shower of flower petals (pushpa-varsha) when the landing page opens.
// It plays once, never takes clicks, and is skipped when the device asks for reduced motion.

const COLOURS = [
  ["#e58fa3", "#b9506d"], // lotus pink
  ["#f2a531", "#b5650f"], // marigold
  ["#f6c35a", "#b5820f"], // yellow marigold
  ["#c8393a", "#7d1c1d"], // sindoor rose
  ["#f4c6cd", "#c27384"], // pale rose
];
const COUNT = 34;
const LAST_MS = 9500; // the longest petal's delay + fall, with a margin

// Fixed pseudo-random layout (a small LCG), so renders stay pure and every visit looks alike.
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const PETALS = Array.from({ length: COUNT }, (_, i) => ({
  id: i,
  left: rand() * 100, // vw
  size: 12 + rand() * 14, // px
  delay: rand() * 2.6, // s
  fall: 5 + rand() * 2.8, // s
  sway: 18 + rand() * 40, // px
  swayTime: 1.6 + rand() * 1.4, // s
  spin: rand() * 360, // deg
  colour: COLOURS[i % COLOURS.length],
}));

export default function PetalShower() {
  const [show, setShow] = useState(
    () => !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    if (!show) return undefined;
    const t = setTimeout(() => setShow(false), LAST_MS);
    return () => clearTimeout(t);
  }, [show]);

  if (!show) return null;
  return (
    <div className="petals" aria-hidden="true">
      {PETALS.map((p) => (
        <span
          key={p.id}
          className="petal"
          style={{
            left: `${p.left}vw`,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.fall}s`,
          }}
        >
          <span
            className="petal-sway"
            style={{ "--sway": `${p.sway}px`, animationDuration: `${p.swayTime}s`, animationDelay: `${p.delay}s` }}
          >
            <svg
              className="petal-art"
              viewBox="0 0 20 28"
              width={p.size}
              height={p.size * 1.4}
              style={{ "--spin": `${p.spin}deg`, animationDelay: `${p.delay}s` }}
            >
              <path d="M10 1 C18 7 19 18 10 27 C1 18 2 7 10 1Z" fill={p.colour[0]} stroke={p.colour[1]} strokeWidth="1" />
              <path d="M10 5 C11 12 11 19 10 24" stroke={p.colour[1]} strokeWidth="0.8" fill="none" opacity="0.6" />
            </svg>
          </span>
        </span>
      ))}
    </div>
  );
}
