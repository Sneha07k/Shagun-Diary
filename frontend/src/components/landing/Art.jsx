// Original SVG art for the welcome page. Nothing here is stock imagery.
// Gradients are defined once in <LandingDefs /> and referenced by id (lpPetal, lpGold, ...).

export function LandingDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="lpPetal" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#CD5374" />
          <stop offset="0.55" stopColor="#E58C9C" />
          <stop offset="1" stopColor="#FBE3E6" />
        </linearGradient>
        <linearGradient id="lpPetalBack" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#DB7A89" />
          <stop offset="0.6" stopColor="#F0B3BD" />
          <stop offset="1" stopColor="#FDEFF1" />
        </linearGradient>
        <linearGradient id="lpGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E7B24A" />
          <stop offset="0.5" stopColor="#C98F2E" />
          <stop offset="1" stopColor="#F2CF7A" />
        </linearGradient>
        <linearGradient id="lpLeaf" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFDB78" />
          <stop offset="1" stopColor="#E9B04A" />
        </linearGradient>
      </defs>
    </svg>
  );
}

const PETAL = "M100 18 C121 48 126 92 100 134 C74 92 79 48 100 18 Z";

// Side-view lotus: layered pointed petals with gold outlines, a seed pod and two cupped front petals.
export function Lotus({ size = 220, className = "", style }) {
  return (
    <svg className={className} style={style} width={size} height={size * 0.8} viewBox="0 0 200 160" aria-hidden="true">
      {[-68, 68, -46, 46].map((a) => (
        <path key={a} d={PETAL} transform={`rotate(${a} 100 138)`} fill="url(#lpPetalBack)" stroke="url(#lpGold)" strokeWidth="1.1" />
      ))}
      {[-24, 24].map((a) => (
        <path key={a} d={PETAL} transform={`rotate(${a} 100 138)`} fill="url(#lpPetal)" stroke="url(#lpGold)" strokeWidth="1.2" />
      ))}
      <path d={PETAL} fill="url(#lpPetal)" stroke="url(#lpGold)" strokeWidth="1.3" />
      <path d="M100 32 L100 118" stroke="#C98F2E" strokeOpacity="0.35" strokeWidth="0.8" />
      <ellipse cx="100" cy="112" rx="14" ry="7" fill="#FFDB78" stroke="url(#lpGold)" strokeWidth="1" />
      {[-6, 0, 6].map((x) => (
        <circle key={x} cx={100 + x} cy="111" r="1.3" fill="#C98F2E" />
      ))}
      <path d="M100 138 C58 134 44 104 58 86 C80 98 96 114 100 138 Z" fill="url(#lpPetal)" stroke="url(#lpGold)" strokeWidth="1.2" />
      <path d="M100 138 C142 134 156 104 142 86 C120 98 104 114 100 138 Z" fill="url(#lpPetal)" stroke="url(#lpGold)" strokeWidth="1.2" />
      <path d="M64 142 Q100 152 136 142" fill="none" stroke="url(#lpGold)" strokeWidth="1.2" />
    </svg>
  );
}

export function LotusBud({ size = 60, className = "", style }) {
  return (
    <svg className={className} style={style} width={size} height={size * 2} viewBox="0 0 60 120" aria-hidden="true">
      <path d="M30 118 C26 92 34 72 30 54" fill="none" stroke="url(#lpGold)" strokeWidth="2" />
      <path d="M30 54 C18 50 10 38 14 28 C24 34 30 42 30 54 Z" fill="url(#lpPetalBack)" stroke="url(#lpGold)" strokeWidth="1" />
      <path d="M30 54 C42 50 50 38 46 28 C36 34 30 42 30 54 Z" fill="url(#lpPetalBack)" stroke="url(#lpGold)" strokeWidth="1" />
      <path d="M30 6 C44 22 46 40 30 54 C14 40 16 22 30 6 Z" fill="url(#lpPetal)" stroke="url(#lpGold)" strokeWidth="1" />
    </svg>
  );
}

export function Leaf({ size = 120, rotate = 0, className = "", style }) {
  return (
    <svg
      className={className}
      style={{ transform: `rotate(${rotate}deg)`, ...style }}
      width={size}
      height={size * 0.58}
      viewBox="0 0 120 70"
      aria-hidden="true"
    >
      <path d="M4 36 C30 2 88 2 116 36 C88 68 30 68 4 36 Z" fill="url(#lpLeaf)" stroke="#C98F2E" strokeWidth="1" />
      <path d="M4 36 L116 36" stroke="#B07A1C" strokeWidth="1" opacity="0.6" />
      {[26, 44, 62, 80].map((x) => (
        <path key={x} d={`M${x} 36 L${x + 11} 14 M${x} 36 L${x + 11} 58`} stroke="#B07A1C" strokeWidth="0.8" opacity="0.5" fill="none" />
      ))}
    </svg>
  );
}

// Four-point sparkle star.
export function Sparkle({ size = 22, color = "#FEAE3E", className = "", style }) {
  return (
    <svg className={className} style={style} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0 Z" fill={color} />
    </svg>
  );
}

export function Swirl({ className = "", style }) {
  return (
    <svg className={className} style={style} width="260" height="60" viewBox="0 0 260 60" aria-hidden="true">
      <path d="M2 40 C40 0 80 70 130 30 S220 0 258 34" fill="none" stroke="#C98F2E" strokeOpacity="0.45" strokeWidth="1.2" />
    </svg>
  );
}

export function LogoMark({ size = 34 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="19" fill="#FFF1E2" stroke="url(#lpGold)" strokeWidth="1.5" />
      <path d="M20 7 C25 13 26 20 20 28 C14 20 15 13 20 7 Z" fill="#CD5374" />
      <path d="M20 28 C12 27 8 21 9 16 C14 18 19 22 20 28 Z" fill="#DB7A89" />
      <path d="M20 28 C28 27 32 21 31 16 C26 18 21 22 20 28 Z" fill="#DB7A89" />
      <path d="M11 30 Q20 35 29 30" fill="none" stroke="url(#lpGold)" strokeWidth="1.3" />
    </svg>
  );
}

// A shagun envelope with a gold border and a rupee seal.
export function Envelope({ width = 170, className = "", style }) {
  return (
    <svg className={className} style={style} width={width} height={width * 0.7} viewBox="0 0 170 118" aria-hidden="true">
      <rect x="3" y="3" width="164" height="112" rx="12" fill="#CD5374" stroke="url(#lpGold)" strokeWidth="2.5" />
      <path d="M6 10 L85 68 L164 10" fill="none" stroke="#F4D49B" strokeWidth="2" opacity="0.9" />
      <path d="M6 112 L66 56 M164 112 L104 56" stroke="#F4D49B" strokeWidth="1.5" opacity="0.6" />
      <circle cx="85" cy="66" r="17" fill="#FFDB78" stroke="#C98F2E" strokeWidth="1.5" />
      <text x="85" y="73" textAnchor="middle" fontSize="19" fontWeight="700" fill="#8A4A12" style={{ fontFamily: "Georgia, serif" }}>
        {"\u20B9"}
      </text>
      <text x="85" y="104" textAnchor="middle" fontSize="11" fill="#FFDB78" style={{ fontFamily: "var(--lp-deva)" }}>
        {"\u0936\u0941\u092D \u0935\u093F\u0935\u093E\u0939"}
      </text>
    </svg>
  );
}

function SmallEnvelope({ x, y, rot, color }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect width="96" height="66" rx="7" fill={color} stroke="#C98F2E" strokeWidth="1.5" />
      <path d="M3 6 L48 38 L93 6" fill="none" stroke="#F4D49B" strokeWidth="1.4" />
      <circle cx="48" cy="38" r="9" fill="#FFDB78" stroke="#C98F2E" />
    </g>
  );
}

// Floor scene: rug, a pile of envelopes, the notebook, a pen, a diya and a speech bubble.
export function MomentScene({ className = "" }) {
  const ring = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    return { x: 260 + 218 * Math.cos(a), y: 292 + 80 * Math.sin(a), c: i % 2 ? "#F7B2BD" : "#FFDB78" };
  });
  const deva = { fontFamily: "var(--lp-deva)" };
  return (
    <svg className={className} viewBox="0 0 520 400" role="img" aria-label="A family counting shagun envelopes around a notebook">
      <ellipse cx="260" cy="292" rx="244" ry="98" fill="#F8D9D2" stroke="url(#lpGold)" strokeWidth="2.5" />
      <ellipse cx="260" cy="292" rx="226" ry="86" fill="none" stroke="#C98F2E" strokeOpacity="0.5" strokeDasharray="4 5" />
      {ring.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r="5" fill={d.c} stroke="#C98F2E" strokeWidth="0.6" />
      ))}

      <g transform="translate(66 196) rotate(-5)">
        <rect width="252" height="134" rx="6" fill="#FFFDF8" stroke="#E2BF7C" strokeWidth="1.5" />
        <line x1="126" y1="0" x2="126" y2="134" stroke="#E2BF7C" />
        {["\u0936\u0930\u094D\u092E\u093E \u091C\u0940 \u0930\u094B\u0939\u093F\u0923\u0940  2100", "\u092E\u0947\u0939\u0930\u093E \u091C\u0940 \u091C\u092F\u092A\u0941\u0930  5100", "\u092A\u093F\u0902\u0915\u0940 \u0915\u0947 \u0938\u0938\u0941\u0930\u093E\u0932  1100", "\u0917\u0941\u092A\u094D\u0924\u093E \u091C\u0940 \u092E\u0947\u0930\u0920  501"].map((t, i) => (
          <text key={t} x="12" y={28 + i * 24} fontSize="11" fill="#4A1E2C" style={deva}>
            {t}
          </text>
        ))}
        <text x="138" y="28" fontSize="11" fill="#4A1E2C" style={deva}>{"\u0938\u0941\u0928\u0940\u0924\u093E \u092C\u0941\u0906  5100"}</text>
        <text x="138" y="52" fontSize="11" fill="#4A1E2C" style={deva}>{"\u0936\u0930\u094D\u092E\u093E \u0905\u0902\u0915\u0932  1100"}</text>
        <line x1="136" y1="49" x2="236" y2="49" stroke="#CD5374" strokeWidth="1.3" />
        <text x="138" y="76" fontSize="11" fill="#4A1E2C" style={deva}>{"\u0930\u093E\u0915\u0947\u0936 \u091C\u0940 ??  2100"}</text>
        <line x1="136" y1="73" x2="226" y2="73" stroke="#CD5374" strokeWidth="1.3" />
        <text x="138" y="100" fontSize="11" fill="#8A5F68" style={deva}>{"\u0935\u094B \u0915\u094C\u0928 \u0925\u0947?"}</text>
      </g>

      <SmallEnvelope x={338} y={176} rot={-12} color="#CD5374" />
      <SmallEnvelope x={372} y={206} rot={9} color="#DB7A89" />
      <SmallEnvelope x={332} y={226} rot={4} color="#FEAE3E" />
      <SmallEnvelope x={384} y={248} rot={-6} color="#F2C45C" />

      <g transform="translate(296 196) rotate(28)">
        <rect width="86" height="7" rx="3" fill="#4A1E2C" />
        <polygon points="86,0 100,3.5 86,7" fill="#C98F2E" />
      </g>

      <path d="M432 322 Q462 356 492 322 Z" fill="#C98F2E" />
      <path d="M462 294 C472 306 470 318 462 320 C454 318 452 306 462 294 Z" fill="#FEAE3E" />
      <path d="M462 306 C466 311 465 316 462 317 C459 316 458 311 462 306 Z" fill="#FFDB78" />

      <path
        d="M28 28 h196 a14 14 0 0 1 14 14 v22 a14 14 0 0 1 -14 14 h-120 l-24 18 l4 -18 h-56 a14 14 0 0 1 -14 -14 v-22 a14 14 0 0 1 14 -14 z"
        fill="#fff"
        stroke="#C98F2E"
        strokeWidth="1.2"
      />
      <text x="42" y="62" fontSize="16" fontStyle="italic" fill="#4A1E2C" style={{ fontFamily: "var(--lp-serif)" }}>
        {"\u2026ikkis sau. Agla!"}
      </text>
    </svg>
  );
}

// Repeating lotus, heart and star pattern for the closing band.
export function PatternBackground({ className = "" }) {
  const petals = [0, 45, 90, 135, 180, 225, 270, 315];
  const heart = "M0 -2 C-5 -9 -13 -2 0 8 C13 -2 5 -9 0 -2 Z";
  return (
    <svg className={className} width="100%" height="100%" aria-hidden="true">
      <defs>
        <pattern id="lpTile" width="180" height="180" patternUnits="userSpaceOnUse">
          {[[50, 52], [140, 142]].map(([cx, cy]) => (
            <g key={cx}>
              {petals.map((a) => (
                <ellipse key={a} cx={cx} cy={cy - 15} rx="6.5" ry="15" transform={`rotate(${a} ${cx} ${cy})`} fill="#F2A7B5" stroke="#C98F2E" strokeWidth="0.8" />
              ))}
              <circle cx={cx} cy={cy} r="6" fill="#FFDB78" stroke="#C98F2E" strokeWidth="0.8" />
            </g>
          ))}
          <path d={heart} transform="translate(140 40)" fill="#E58C9C" />
          <path d={heart} transform="translate(50 146) scale(0.9)" fill="#FFDB78" />
          <path d="M92 90 C93 96 96 99 102 100 C96 101 93 104 92 110 C91 104 88 101 82 100 C88 99 91 96 92 90 Z" fill="#C98F2E" opacity="0.8" />
          {[[92, 14], [92, 170], [8, 96], [174, 96], [10, 12]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="2.2" fill="#C98F2E" opacity="0.7" />
          ))}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#lpTile)" />
    </svg>
  );
}

const iconProps = {
  width: 26,
  height: 26,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "#CD5374",
  strokeWidth: 1.7,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
};

export const Icons = {
  Search: () => (
    <svg {...iconProps}>
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="M15 15l5 5" />
      <path d="M9 9a1.8 1.8 0 1 1 2.4 1.7c-.6.3-.9.7-.9 1.3" />
    </svg>
  ),
  Check: () => (
    <svg {...iconProps}>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M8 12.5l3 3 5-6" />
    </svg>
  ),
  Book: () => (
    <svg {...iconProps}>
      <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" />
      <path d="M5 17a3 3 0 0 1 3-3h11" />
    </svg>
  ),
  Chat: () => (
    <svg {...iconProps}>
      <path d="M4 5h16v11H9l-5 4z" />
      <path d="M10 8.5h4M12 8.5V13" />
    </svg>
  ),
  Phone: () => (
    <svg {...iconProps}>
      <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
      <path d="M11 18.5h2" />
    </svg>
  ),
  Mic: ({ color = "#FFF8F2" }) => (
    <svg {...iconProps} stroke={color}>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  ),
};
