import { useId } from "react";

// Hand-drawn SVG art for the whole app, in one style: flat pigments, fine dark outlines and
// gold detailing, after Pichwai, Phad and Rajasthani miniature painting. Everything here is
// decoration: each piece is aria-hidden and never takes pointer events (see art.css).

const C = {
  forest: "#2f5233",
  forestDark: "#1f3a24",
  olive: "#6b7a3a",
  oliveLight: "#8a9a4e",
  lotus: "#d9798f",
  lotusLight: "#efbcc3",
  lotusLine: "#8e2f48",
  maroon: "#7a1f2b",
  maroonDeep: "#5a1420",
  sindoor: "#b8322a",
  gold: "#c99a45",
  goldLight: "#e3c27a",
  terracotta: "#b5653d",
  teal: "#2f6f6a",
  tealDark: "#1f4f4b",
  ivory: "#f8f0de",
  parchment: "#f1e0bd",
  marigold: "#e08a1e",
  marigoldLight: "#f2b43a",
};

// SVG ids must be unique on the page and safe inside url(#...).
function useSvgId(prefix) {
  return prefix + useId().replace(/[^a-zA-Z0-9_-]/g, "");
}

function Svg({ className = "", viewBox, children, ...rest }) {
  return (
    <svg className={`art ${className}`} viewBox={viewBox} aria-hidden="true" focusable="false" {...rest}>
      {children}
    </svg>
  );
}

// ---------------------------------------------------------------- foliage

const leftEdge = (y) => 12 + 58 * ((y - 200) / 200) ** 2;
const rightEdge = (y) => 128 - 54 * ((y - 210) / 210) ** 2;

/** A tall banana leaf with ribbed veins and the small tears real leaves have. */
export function BananaLeaf({ className = "" }) {
  const veins = Array.from({ length: 23 }, (_, i) => 40 + i * 16);
  const tears = [104, 168, 248, 312];
  return (
    <Svg className={className} viewBox="0 0 140 420" preserveAspectRatio="xMidYMax meet">
      <path
        d="M70 418 C40 360 14 280 12 190 C10 110 34 50 78 6 C96 60 124 130 128 210 C132 300 104 370 74 418 Z"
        fill={C.forest}
        stroke={C.forestDark}
        strokeWidth="1.6"
      />
      <path d="M74 416 C100 368 130 300 128 210 C124 130 96 60 78 8 C70 150 70 300 74 416 Z" fill={C.olive} opacity="0.9" />
      {veins.map((y) => (
        <g key={y} stroke={C.forestDark} strokeWidth="0.9" opacity="0.45">
          <path d={`M71 ${y} Q${(71 + leftEdge(y)) / 2} ${y - 6} ${leftEdge(y) + 4} ${y - 22}`} fill="none" />
          <path d={`M74 ${y} Q${(74 + rightEdge(y)) / 2} ${y - 6} ${rightEdge(y) - 4} ${y - 22}`} fill="none" />
        </g>
      ))}
      {tears.map((y, i) => (
        <path
          key={y}
          d={i % 2 ? `M${rightEdge(y) + 1} ${y - 20} L${rightEdge(y) - 26} ${y - 8}` : `M${leftEdge(y) - 1} ${y - 20} L${leftEdge(y) + 26} ${y - 8}`}
          stroke={C.parchment}
          strokeWidth="2.2"
        />
      ))}
      <path d="M72 418 C66 300 64 160 78 8" stroke="#d8c784" strokeWidth="3" fill="none" />
    </Svg>
  );
}

const PETAL = "M0 0 C-13 -12 -12 -36 0 -50 C12 -36 13 -12 0 0Z";

/** A full lotus bloom, layered petals in the Nathdwara manner. */
export function Lotus({ className = "" }) {
  return (
    <Svg className={className} viewBox="0 0 120 90">
      <g transform="translate(60 78)">
        {[-64, -38, -13, 13, 38, 64].map((r) => (
          <path key={r} d={PETAL} transform={`rotate(${r}) scale(0.92)`} fill={C.lotusLight} stroke={C.lotusLine} strokeWidth="1.1" />
        ))}
        {[-78, 78].map((r) => (
          <path key={r} d={PETAL} transform={`rotate(${r}) scale(0.7)`} fill={C.lotus} stroke={C.lotusLine} strokeWidth="1.1" />
        ))}
        {[-48, -24, 0, 24, 48].map((r) => (
          <g key={r} transform={`rotate(${r})`}>
            <path d={PETAL} fill={C.lotus} stroke={C.lotusLine} strokeWidth="1.2" />
            <path d="M0 -6 L0 -40" stroke="#f8dde0" strokeWidth="1" opacity="0.75" />
          </g>
        ))}
        <ellipse cx="0" cy="3" rx="17" ry="4.5" fill={C.olive} stroke={C.forestDark} strokeWidth="1" />
        <path d="M-10 -2 Q0 -9 10 -2" fill="none" stroke={C.gold} strokeWidth="1.6" />
      </g>
    </Svg>
  );
}

/** A closed lotus bud on its stem: an occasion still to come. */
export function LotusBud({ className = "" }) {
  return (
    <Svg className={className} viewBox="0 0 40 90">
      <path d="M20 90 C19 72 21 60 20 44" stroke={C.olive} strokeWidth="2.4" fill="none" />
      <path d="M20 6 C31 18 33 32 20 46 C7 32 9 18 20 6Z" fill={C.lotus} stroke={C.lotusLine} strokeWidth="1.2" />
      <path d="M20 12 C24 22 24 34 20 44" stroke="#f8dde0" strokeWidth="1" fill="none" opacity="0.8" />
      <path d="M20 46 C11 42 8 34 9 27 C14 34 17 39 20 46Z" fill={C.oliveLight} stroke={C.forestDark} strokeWidth="1" />
      <path d="M20 46 C29 42 32 34 31 27 C26 34 23 39 20 46Z" fill={C.oliveLight} stroke={C.forestDark} strokeWidth="1" />
    </Svg>
  );
}

/** A floating lotus leaf. */
export function LotusPad({ className = "" }) {
  return (
    <Svg className={className} viewBox="0 0 100 30">
      <ellipse cx="50" cy="15" rx="48" ry="12" fill="#4f7a45" stroke={C.forestDark} strokeWidth="1.2" />
      <path d="M50 15 L62 4 L70 6Z" fill={C.tealDark} />
      {[-70, -40, -10, 20, 150, 180, 210].map((a) => (
        <path
          key={a}
          d={`M50 15 L${50 + 44 * Math.cos((a * Math.PI) / 180)} ${15 + 10 * Math.sin((a * Math.PI) / 180)}`}
          stroke="#86a868"
          strokeWidth="0.8"
        />
      ))}
    </Svg>
  );
}

// ---------------------------------------------------------------- creatures and objects

/** Ally the parrot, perched on a branch. */
export function Parrot({ className = "" }) {
  return (
    <Svg className={className} viewBox="0 0 120 160">
      <path d="M8 116 C40 108 80 112 116 104" stroke="#6b4a2b" strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d="M96 107 C100 96 110 92 116 94 C112 102 104 108 96 107Z" fill={C.olive} stroke={C.forestDark} strokeWidth="1" />
      <path d="M20 113 C16 102 6 98 2 100 C6 108 12 113 20 113Z" fill={C.olive} stroke={C.forestDark} strokeWidth="1" />
      <path d="M66 94 C80 118 92 140 106 158 C94 150 78 132 60 104Z" fill="#2f7a4a" stroke={C.forestDark} strokeWidth="1.2" />
      <path d="M70 96 C78 114 84 126 92 140 C84 132 74 118 66 102Z" fill="#5aa95a" />
      <path d="M52 50 C72 52 84 74 78 98 C74 112 60 116 50 106 C40 94 38 66 52 50Z" fill="#4e9a52" stroke={C.forestDark} strokeWidth="1.4" />
      <path d="M58 62 C74 66 80 86 74 104 C66 98 58 84 56 66Z" fill="#357a3e" stroke={C.forestDark} strokeWidth="1.1" />
      <path d="M60 74 Q66 76 70 74 M61 84 Q67 86 72 84 M63 94 Q68 96 72 94" stroke="#8cc97e" strokeWidth="1" fill="none" />
      <circle cx="48" cy="40" r="16" fill="#5aa95a" stroke={C.forestDark} strokeWidth="1.4" />
      <path d="M36 52 C44 59 56 59 63 50" stroke={C.sindoor} strokeWidth="2.6" fill="none" />
      <path d="M38 55 C46 62 56 61 62 54" stroke="#1f1a17" strokeWidth="1.6" fill="none" />
      <path d="M34 34 C23 34 21 46 27 53 C29 46 33 44 38 44Z" fill={C.sindoor} stroke={C.maroonDeep} strokeWidth="1.2" />
      <circle cx="44" cy="36" r="3.4" fill={C.ivory} stroke="#1f1a17" strokeWidth="1" />
      <circle cx="43.4" cy="36" r="1.5" fill="#1f1a17" />
      <path d="M56 110 l-3 7 M62 111 l1 7" stroke="#6b4a2b" strokeWidth="2" strokeLinecap="round" />
    </Svg>
  );
}

/** A copper kalash with mango leaves and a coconut: where the shagun is kept. */
export function Kalash({ className = "" }) {
  return (
    <Svg className={className} viewBox="0 0 100 120">
      <g transform="translate(50 44)">
        {[-62, -31, 0, 31, 62].map((r) => (
          <g key={r} transform={`rotate(${r})`}>
            <path d="M0 0 C-7 -10 -6 -26 0 -36 C6 -26 7 -10 0 0Z" fill={C.olive} stroke={C.forestDark} strokeWidth="1" />
            <path d="M0 -2 L0 -32" stroke="#a9b86c" strokeWidth="0.8" />
          </g>
        ))}
      </g>
      <ellipse cx="50" cy="30" rx="12" ry="14" fill="#8a5a32" stroke="#4a2e18" strokeWidth="1.2" />
      <path d="M44 18 C46 12 50 10 50 6 C51 10 55 12 56 18" fill="none" stroke="#6b4a2b" strokeWidth="1.4" />
      <path d="M36 44 L39 54 L61 54 L64 44Z" fill="#a0532e" stroke="#5c2a12" strokeWidth="1.2" />
      <ellipse cx="50" cy="44" rx="17" ry="4" fill={C.goldLight} stroke="#5c2a12" strokeWidth="1.2" />
      <path d="M39 54 C13 60 11 100 29 112 L71 112 C89 100 87 60 61 54Z" fill={C.terracotta} stroke="#5c2a12" strokeWidth="1.4" />
      <path d="M20 76 C38 84 62 84 80 76 L81 86 C62 94 38 94 19 86Z" fill={C.gold} stroke="#5c2a12" strokeWidth="1" />
      {[28, 39, 50, 61, 72].map((x) => (
        <circle key={x} cx={x} cy={x === 50 ? 86 : 85} r="2" fill={C.sindoor} />
      ))}
      <path d="M30 64 C26 72 26 80 28 88" stroke="#e9a57d" strokeWidth="2.4" fill="none" opacity="0.7" strokeLinecap="round" />
      <ellipse cx="50" cy="112" rx="22" ry="3" fill="#5c2a12" />
    </Svg>
  );
}

// ---------------------------------------------------------------- architecture

/** A small chhatri pavilion for the haveli roofline. */
export function Chhatri({ className = "" }) {
  return (
    <Svg className={className} viewBox="0 0 60 60" preserveAspectRatio="xMidYMax meet">
      <path d="M30 2 V10" stroke={C.gold} strokeWidth="1.6" />
      <circle cx="30" cy="3" r="2" fill={C.gold} />
      <path d="M12 38 C12 24 24 16 30 10 C36 16 48 24 48 38Z" fill={C.maroon} stroke={C.gold} strokeWidth="1.3" />
      <path d="M18 38 C18 28 26 21 30 16" stroke={C.goldLight} strokeWidth="0.8" fill="none" opacity="0.6" />
      <rect x="7" y="37" width="46" height="4" fill={C.gold} />
      <rect x="11" y="41" width="5" height="19" fill={C.maroonDeep} />
      <rect x="44" y="41" width="5" height="19" fill={C.maroonDeep} />
      <path d="M16 60 V50 C16 45 23 43 30 43 C37 43 44 45 44 50 V60" fill="#e9d2a6" stroke={C.gold} strokeWidth="1.2" />
    </Svg>
  );
}

/** The central onion dome over the brand. */
export function Dome({ className = "" }) {
  return (
    <Svg className={className} viewBox="0 0 160 80" preserveAspectRatio="xMidYMax meet">
      <path d="M80 1 V12" stroke={C.gold} strokeWidth="2" />
      <circle cx="80" cy="3" r="2.6" fill={C.gold} />
      <path d="M80 12 C82 18 86 22 92 26 C108 36 124 44 122 66 L38 66 C36 44 52 36 68 26 C74 22 78 18 80 12Z" fill={C.maroon} stroke={C.gold} strokeWidth="1.6" />
      <path d="M62 34 C70 28 76 22 80 14" stroke={C.goldLight} strokeWidth="1" fill="none" opacity="0.6" />
      {[46, 58, 70, 82, 94, 106].map((x) => (
        <path key={x} d={`M${x} 66 C${x} 58 ${x + 12} 58 ${x + 12} 66`} fill={C.maroonDeep} stroke={C.gold} strokeWidth="1" />
      ))}
      <rect x="30" y="66" width="100" height="5" fill={C.gold} />
      <rect x="36" y="71" width="88" height="9" fill={C.maroonDeep} />
    </Svg>
  );
}

/** A scalloped Mughal arch outline. Stretches to any box; the stroke stays fine. */
export function ArchShape({ className = "" }) {
  return (
    <svg className={`art arch-shape ${className}`} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path
        d="M2 100 V48 C2 40 6 36 10 36 C10 28 15 22 21 22 C21 14 28 9 35 10 C38 4 44 3 50 1 C56 3 62 4 65 10 C72 9 79 14 79 22 C85 22 90 28 90 36 C94 36 98 40 98 48 V100 Z"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

// ---------------------------------------------------------------- bands and borders

/** A toran: marigolds and mango leaves strung across a doorway. */
export function Toran({ className = "" }) {
  const id = useSvgId("toran");
  return (
    <svg className={`art toran ${className}`} width="100%" height="34" aria-hidden="true" focusable="false">
      <defs>
        <pattern id={id} width="44" height="34" patternUnits="userSpaceOnUse">
          <path d="M0 4 Q11 10 22 4 T44 4" stroke={C.maroon} strokeWidth="1.4" fill="none" />
          <circle cx="11" cy="10" r="4.6" fill={C.marigold} stroke="#9a4d0c" strokeWidth="0.8" />
          <circle cx="11" cy="10" r="2" fill={C.marigoldLight} />
          <circle cx="11" cy="18" r="3.6" fill={C.marigoldLight} stroke="#9a4d0c" strokeWidth="0.8" />
          <path d="M33 6 C28 13 28 23 33 31 C38 23 38 13 33 6Z" fill={C.olive} stroke={C.forestDark} strokeWidth="0.9" />
          <path d="M33 8 V29" stroke="#a9b86c" strokeWidth="0.7" />
        </pattern>
      </defs>
      <rect width="100%" height="34" fill={`url(#${id})`} />
    </svg>
  );
}

/** Pichwai pond water: a scalloped edge over rows of waves. */
export function ScallopWater({ className = "", height = 46 }) {
  const edge = useSvgId("edge");
  const wave = useSvgId("wave");
  return (
    <svg className={`art water ${className}`} width="100%" height={height} aria-hidden="true" focusable="false">
      <defs>
        <pattern id={edge} width="24" height="12" patternUnits="userSpaceOnUse">
          <path d="M0 12 A12 12 0 0 1 24 12Z" fill={C.teal} stroke={C.gold} strokeWidth="1.2" />
        </pattern>
        <pattern id={wave} width="40" height="12" patternUnits="userSpaceOnUse">
          <rect width="40" height="12" fill={C.teal} />
          <path d="M0 8 Q10 2 20 8 T40 8" stroke="#8fbcb1" strokeWidth="1.1" fill="none" />
        </pattern>
      </defs>
      <rect y="0" width="100%" height="12" fill={`url(#${edge})`} />
      <rect y="12" width="100%" height={height - 12} fill={`url(#${wave})`} />
    </svg>
  );
}

/** An ornamental divider: gold rule, diamonds and a lotus at the centre. */
export function Divider({ label, className = "" }) {
  return (
    <div className={`divider ${className}`} aria-hidden={label ? undefined : "true"}>
      <span className="divider-rule" />
      {label ? <span className="divider-label">{label}</span> : <Lotus className="divider-lotus" />}
      <span className="divider-rule" />
    </div>
  );
}

// ---------------------------------------------------------------- the background world

export function Cloud({ className = "" }) {
  return (
    <Svg className={className} viewBox="0 0 160 60">
      <path
        d="M14 48 C4 48 2 36 12 33 C10 22 24 16 32 23 C36 10 54 8 60 20 C66 8 86 8 90 22 C98 12 116 16 114 28 C126 24 138 32 132 42 C142 44 140 52 130 52 L22 52 C16 52 14 50 14 48Z"
        fill="#fbf4e4"
        stroke={C.gold}
        strokeWidth="1.2"
      />
      <path d="M34 36 q6 -8 12 0 M64 32 q6 -8 12 0 M94 36 q6 -8 12 0" stroke={C.gold} strokeWidth="1" fill="none" opacity="0.7" />
    </Svg>
  );
}

export function Hills({ className = "" }) {
  return (
    <Svg className={className} viewBox="0 0 1440 260" preserveAspectRatio="xMidYMax slice">
      <path d="M0 170 C160 110 300 150 420 120 C560 84 660 150 800 118 C940 86 1080 140 1200 104 C1300 76 1380 110 1440 96 V260 H0Z" fill="#e7c29a" opacity="0.55" />
      <g fill="#c98a62" opacity="0.35">
        <rect x="1040" y="70" width="120" height="50" />
        <path d="M1040 70 C1040 50 1060 40 1070 30 C1080 40 1100 50 1100 70Z" />
        <path d="M1100 70 C1100 54 1116 46 1130 36 C1144 46 1160 54 1160 70Z" />
        <rect x="1060" y="84" width="10" height="16" fill="#f1e0bd" />
        <rect x="1126" y="84" width="10" height="16" fill="#f1e0bd" />
      </g>
      <path d="M0 210 C180 160 320 200 480 176 C640 152 760 206 940 180 C1100 156 1260 200 1440 170 V260 H0Z" fill="#d7a37c" opacity="0.45" />
      {[90, 230, 610, 760, 1290, 1380].map((x, i) => (
        <g key={x} transform={`translate(${x} ${i % 2 ? 182 : 168})`} opacity="0.55">
          <rect x="-2" y="0" width="4" height="18" fill="#6b4a2b" />
          <circle cx="0" cy="-6" r="13" fill={C.olive} />
          <circle cx="-8" cy="2" r="8" fill={C.olive} />
          <circle cx="8" cy="2" r="8" fill={C.olive} />
        </g>
      ))}
    </Svg>
  );
}

/**
 * The painted world behind every screen, back to front: parchment sky with clouds, terracotta
 * hills with a distant haveli, banana leaves at the edges and a lotus pond along the floor.
 */
export function World({ pond = true }) {
  return (
    <div className="world" aria-hidden="true">
      <Cloud className="world-cloud c1" />
      <Cloud className="world-cloud c2" />
      <Cloud className="world-cloud c3" />
      <Hills className="world-hills" />
      <BananaLeaf className="world-leaf left" />
      <BananaLeaf className="world-leaf left back" />
      <BananaLeaf className="world-leaf right" />
      <BananaLeaf className="world-leaf right back" />
      {pond && (
        <div className="world-pond">
          <ScallopWater height={54} />
          <LotusPad className="pond-pad p1" />
          <LotusPad className="pond-pad p2" />
          <Lotus className="pond-lotus l1" />
          <LotusBud className="pond-bud b1" />
          <Lotus className="pond-lotus l2" />
        </div>
      )}
    </div>
  );
}

/** The haveli roofline: chhatris either side of a central dome. */
export function Roofline() {
  return (
    <div className="roofline" aria-hidden="true">
      <Chhatri className="roof-chhatri r-far" />
      <Chhatri className="roof-chhatri r-mid" />
      <Chhatri className="roof-chhatri" />
      <Dome className="roof-dome" />
      <Chhatri className="roof-chhatri" />
      <Chhatri className="roof-chhatri r-mid" />
      <Chhatri className="roof-chhatri r-far" />
    </div>
  );
}
