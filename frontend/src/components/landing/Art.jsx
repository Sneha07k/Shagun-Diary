// Art for the landing page only, in the same painted style as src/art/Art.jsx:
// flat pigments, fine dark outlines and gold detailing. All decorative (aria-hidden).

const INK = "#3b2a20";
const GOLD = "#c99a45";
const GOLD_LIGHT = "#e3c27a";
const SINDOOR = "#b8322a";
const MAROON = "#7a1f2b";
const MARIGOLD = "#e08a1e";

function Svg({ className = "", viewBox, children }) {
  return (
    <svg className={`art ${className}`} viewBox={viewBox} aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

/** A royal elephant in a red-and-gold jhool, Phad style, facing right. */
export function Elephant({ className = "" }) {
  return (
    <Svg className={className} viewBox="0 0 170 124">
      <path d="M30 62 C22 66 18 76 20 86" stroke={INK} strokeWidth="2" fill="none" />
      <path d="M18 84 l-3 7 l6 -2z" fill={INK} />
      <rect x="40" y="84" width="15" height="32" rx="3" fill="#9c988f" stroke={INK} strokeWidth="1.6" />
      <rect x="98" y="84" width="15" height="32" rx="3" fill="#9c988f" stroke={INK} strokeWidth="1.6" />
      <path d="M28 60 C26 36 54 26 86 28 C112 30 128 44 128 62 L128 72 C128 82 122 88 114 90 L114 118 L100 118 L99 92 L56 92 L55 118 L41 118 L40 90 C32 86 28 74 28 60Z" fill="#aaa69d" stroke={INK} strokeWidth="1.8" />
      <rect x="42" y="112" width="13" height="6" fill={GOLD_LIGHT} stroke={INK} strokeWidth="0.8" />
      <rect x="100" y="112" width="13" height="6" fill={GOLD_LIGHT} stroke={INK} strokeWidth="0.8" />
      <path d="M48 34 C66 28 94 28 112 34 L108 74 C92 80 66 80 52 74Z" fill={SINDOOR} stroke={INK} strokeWidth="1.4" />
      <path d="M54 40 C68 35 92 35 106 40 L103 68 C90 73 68 73 57 68Z" fill="none" stroke={GOLD_LIGHT} strokeWidth="1.6" />
      <path d="M52 74 q4 6 8 0 q4 6 8 0 q4 6 8 0 q4 6 8 0 q4 6 8 0 q4 6 8 0 q4 6 8 0" fill="none" stroke={GOLD} strokeWidth="1.6" />
      {[64, 80, 96].map((x) => (
        <circle key={x} cx={x} cy="54" r="4" fill={GOLD_LIGHT} stroke={INK} strokeWidth="0.7" />
      ))}
      <path d="M118 30 C134 20 160 30 158 54 C157 66 150 72 146 74 L120 72 C112 60 110 40 118 30Z" fill="#aaa69d" stroke={INK} strokeWidth="1.8" />
      <path d="M124 38 C112 38 108 58 118 70 C128 66 132 52 124 38Z" fill="#8f8b83" stroke={INK} strokeWidth="1.4" />
      <path d="M152 64 C160 80 154 96 160 106 C163 112 168 108 166 102" stroke="#aaa69d" strokeWidth="10" strokeLinecap="round" fill="none" />
      <path d="M152 64 C160 80 154 96 160 106 C163 112 168 108 166 102" stroke={INK} strokeWidth="1.4" fill="none" opacity="0.5" />
      <path d="M142 70 C148 78 156 80 162 76" stroke="#f6eedd" strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d="M134 26 C140 22 150 24 154 30 L146 40 Z" fill={GOLD} stroke={INK} strokeWidth="1" />
      <circle cx="146" cy="46" r="2.6" fill={INK} />
      <path d="M142 42 q4 -3 8 0" stroke={INK} strokeWidth="1" fill="none" />
    </Svg>
  );
}

/** A Pichwai cow with a marigold garland and a festive back-cloth, facing right. */
export function Cow({ className = "" }) {
  return (
    <Svg className={className} viewBox="0 0 150 104">
      <path d="M26 42 C16 48 16 64 20 76" stroke={INK} strokeWidth="1.8" fill="none" />
      <path d="M17 74 c-3 4 -2 9 3 10 c2 -4 1 -8 -3 -10z" fill={INK} />
      <rect x="34" y="66" width="9" height="30" fill="#efe6d6" stroke={INK} strokeWidth="1.4" />
      <rect x="90" y="66" width="9" height="30" fill="#efe6d6" stroke={INK} strokeWidth="1.4" />
      <path d="M26 46 C26 32 46 28 72 30 C98 30 112 34 114 48 C116 60 110 68 102 70 L44 70 C32 68 26 58 26 46Z" fill="#faf4e8" stroke={INK} strokeWidth="1.8" />
      <ellipse cx="50" cy="44" rx="9" ry="6" fill="#d9b48a" opacity="0.6" />
      <ellipse cx="88" cy="52" rx="7" ry="5" fill="#d9b48a" opacity="0.6" />
      <path d="M52 32 C66 28 82 28 94 32 L92 54 C80 58 66 58 54 54Z" fill={MAROON} stroke={INK} strokeWidth="1.2" />
      <path d="M54 54 q3 5 6 0 q3 5 6 0 q3 5 6 0 q3 5 6 0 q3 5 6 0 q3 5 6 0 q3 5 6 0" fill="none" stroke={GOLD_LIGHT} strokeWidth="1.4" />
      <circle cx="73" cy="42" r="4" fill={GOLD_LIGHT} stroke={INK} strokeWidth="0.7" />
      <rect x="33" y="92" width="11" height="5" fill={INK} />
      <rect x="89" y="92" width="11" height="5" fill={INK} />
      <path d="M110 38 C114 26 132 24 138 34 C142 42 138 54 130 58 C122 60 114 56 112 48Z" fill="#faf4e8" stroke={INK} strokeWidth="1.8" />
      <path d="M118 30 C112 22 114 16 120 12" stroke="#8a6a3a" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path d="M130 28 C136 22 134 16 128 12" stroke="#8a6a3a" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path d="M112 36 C104 34 100 40 104 44 C108 44 110 40 112 36Z" fill="#efe6d6" stroke={INK} strokeWidth="1.2" />
      <ellipse cx="134" cy="52" rx="6" ry="4.5" fill="#e7a9a6" stroke={INK} strokeWidth="1" />
      <circle cx="126" cy="38" r="2.2" fill={INK} />
      <circle cx="124" cy="30" r="2.4" fill={SINDOOR} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <circle key={i} cx={106 + i * 4} cy={58 + Math.sin(i) * 3} r="2.8" fill={MARIGOLD} stroke="#9a4d0c" strokeWidth="0.6" />
      ))}
    </Svg>
  );
}

/** A clay diya with a flickering flame. */
export function Diya({ className = "" }) {
  return (
    <Svg className={`diya ${className}`} viewBox="0 0 40 34">
      <ellipse className="diya-glow" cx="20" cy="10" rx="9" ry="10" fill="#ffd27a" opacity="0.35" />
      <path className="diya-flame" d="M20 2 C24 8 25 13 20 17 C15 13 16 8 20 2Z" fill={MARIGOLD} />
      <path d="M20 7 C22 10 22 13 20 15 C18 13 18 10 20 7Z" fill="#ffe08a" />
      <path d="M3 19 C7 31 33 31 37 19Z" fill="#b5653d" stroke="#5c2a12" strokeWidth="1.2" />
      <path d="M3 19 H37" stroke={GOLD} strokeWidth="2" />
      <path d="M10 24 q2 2 4 0 M18 25 q2 2 4 0 M26 24 q2 2 4 0" stroke={GOLD_LIGHT} strokeWidth="1" fill="none" />
    </Svg>
  );
}

/** A red shagun envelope with a gold border and a ₹ seal. */
export function ShagunEnvelope({ className = "" }) {
  return (
    <Svg className={className} viewBox="0 0 84 54">
      <rect x="2" y="2" width="80" height="50" rx="3" fill={SINDOOR} stroke="#6e1a14" strokeWidth="1.4" />
      <rect x="6" y="6" width="72" height="42" rx="2" fill="none" stroke={GOLD_LIGHT} strokeWidth="1" strokeDasharray="3 2" />
      <path d="M2 4 L42 30 L82 4" fill="#a02a22" stroke="#6e1a14" strokeWidth="1.2" />
      <circle cx="42" cy="30" r="9" fill={GOLD} stroke="#6e1a14" strokeWidth="1" />
      <text x="42" y="34.5" textAnchor="middle" fontSize="12" fontWeight="700" fill={MAROON} fontFamily="system-ui, sans-serif">{"\u20B9"}</text>
    </Svg>
  );
}

/** An open bahi-khata: red cloth binding, ruled pages and handwritten lines. */
export function OpenBook({ className = "" }) {
  const lines = [22, 32, 42, 52, 62];
  return (
    <Svg className={className} viewBox="0 0 150 92">
      <path d="M4 10 L74 16 L74 90 L4 82Z" fill="#a02a22" stroke="#5a1410" strokeWidth="1.2" />
      <path d="M146 10 L76 16 L76 90 L146 82Z" fill="#a02a22" stroke="#5a1410" strokeWidth="1.2" />
      <path d="M8 8 L74 14 L74 84 L8 78Z" fill="#fbf2dc" stroke="#8a5a32" strokeWidth="1" />
      <path d="M142 8 L76 14 L76 84 L142 78Z" fill="#fbf2dc" stroke="#8a5a32" strokeWidth="1" />
      <path d="M20 12 L20 80" stroke={SINDOOR} strokeWidth="0.8" opacity="0.6" />
      <path d="M88 13 L88 82" stroke={SINDOOR} strokeWidth="0.8" opacity="0.6" />
      {lines.map((y, i) => (
        <g key={y} stroke={INK} strokeWidth="1.2" fill="none" strokeLinecap="round" opacity="0.75">
          <path d={`M24 ${y + i * 0.6} q6 -3 12 0 t12 0 t10 -1`} />
          <path d={`M60 ${y + i * 0.6} h8`} stroke={SINDOOR} />
          <path d={`M92 ${y + 1} q6 -3 12 0 t12 0`} />
          <path d={`M126 ${y + 1} h8`} stroke={SINDOOR} />
        </g>
      ))}
      <circle cx="40" cy="74" r="5" fill="none" stroke={SINDOOR} strokeWidth="1" />
      <path d="M38 74 h4 M40 72 v4" stroke={SINDOOR} strokeWidth="1" />
    </Svg>
  );
}
