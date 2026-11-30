const ART_BY_ICON = {
  blocks: (
    <svg viewBox="0 0 96 72" aria-hidden="true">
      <rect x="16" y="38" width="28" height="24" rx="6" fill="#152946" />
      <rect x="48" y="38" width="32" height="24" rx="6" fill="#A8D8CE" />
      <polygon points="48,10 22,34 74,34" fill="#E8C78E" />
      <circle cx="48" cy="24" r="4.5" fill="#FFFFFF" />
      <circle cx="30" cy="50" r="4" fill="#F3C6C1" />
      <rect x="58" y="45" width="12" height="10" rx="3" fill="#152946" />
    </svg>
  ),
  train: (
    <svg viewBox="0 0 96 72" aria-hidden="true">
      <rect x="14" y="28" width="36" height="22" rx="6" fill="#152946" />
      <rect x="20" y="16" width="14" height="14" rx="4" fill="#E8C78E" />
      <rect x="54" y="32" width="28" height="18" rx="5" fill="#A8D8CE" />
      <line x1="48" y1="42" x2="56" y2="42" stroke="#152946" strokeWidth="3" />
      <circle cx="25" cy="54" r="6.5" fill="#F3C6C1" stroke="#152946" strokeWidth="2.5" />
      <circle cx="41" cy="54" r="6.5" fill="#F3C6C1" stroke="#152946" strokeWidth="2.5" />
      <circle cx="68" cy="54" r="6.5" fill="#E8C78E" stroke="#152946" strokeWidth="2.5" />
    </svg>
  ),
  bear: (
    <svg viewBox="0 0 96 72" aria-hidden="true">
      <circle cx="33" cy="20" r="8" fill="#E8C78E" />
      <circle cx="63" cy="20" r="8" fill="#E8C78E" />
      <circle cx="48" cy="38" r="22" fill="#E8C78E" />
      <ellipse cx="48" cy="44" rx="10" ry="8" fill="#FFFFFF" />
      <circle cx="41" cy="34" r="2.8" fill="#152946" />
      <circle cx="55" cy="34" r="2.8" fill="#152946" />
      <circle cx="48" cy="41" r="3" fill="#152946" />
      <path d="M36 56c4 4 20 4 24 0" stroke="#F3C6C1" strokeWidth="5" strokeLinecap="round" fill="none" />
    </svg>
  ),
  music: (
    <svg viewBox="0 0 96 72" aria-hidden="true">
      <rect x="14" y="22" width="11" height="36" rx="5" fill="#F3C6C1" />
      <rect x="29" y="25" width="11" height="30" rx="5" fill="#E8C78E" />
      <rect x="44" y="28" width="11" height="24" rx="5" fill="#A8D8CE" />
      <rect x="59" y="30" width="11" height="20" rx="5" fill="#D5CEE8" />
      <line x1="20" y1="14" x2="78" y2="26" stroke="#152946" strokeWidth="3" strokeLinecap="round" />
      <circle cx="79" cy="26" r="5" fill="#152946" />
    </svg>
  ),
  planet: (
    <svg viewBox="0 0 96 72" aria-hidden="true">
      <circle cx="48" cy="36" r="18" fill="#A8D8CE" />
      <ellipse
        cx="48"
        cy="36"
        rx="32"
        ry="9"
        fill="none"
        stroke="#152946"
        strokeWidth="3"
        transform="rotate(-16 48 36)"
      />
      <circle cx="24" cy="18" r="4" fill="#E8C78E" />
      <circle cx="74" cy="52" r="5" fill="#F3C6C1" />
    </svg>
  ),
  robot: (
    <svg viewBox="0 0 96 72" aria-hidden="true">
      <line x1="48" y1="10" x2="48" y2="20" stroke="#152946" strokeWidth="3" strokeLinecap="round" />
      <circle cx="48" cy="9" r="4" fill="#F3C6C1" />
      <rect x="26" y="20" width="44" height="34" rx="10" fill="#152946" />
      <circle cx="39" cy="35" r="5" fill="#A8D8CE" />
      <circle cx="57" cy="35" r="5" fill="#A8D8CE" />
      <rect x="38" y="45" width="20" height="4" rx="2" fill="#E8C78E" />
      <rect x="34" y="56" width="10" height="7" rx="3" fill="#D5CEE8" />
      <rect x="52" y="56" width="10" height="7" rx="3" fill="#D5CEE8" />
    </svg>
  ),
  kitchen: (
    <svg viewBox="0 0 96 72" aria-hidden="true">
      <ellipse cx="48" cy="48" rx="30" ry="10" fill="#E2E7EE" />
      <ellipse cx="48" cy="43" rx="22" ry="7" fill="#E8C78E" />
      <ellipse cx="48" cy="37" rx="20" ry="6.5" fill="#F3C6C1" />
      <circle cx="48" cy="31" r="6" fill="#A8D8CE" />
      <circle cx="48" cy="24" r="2.5" fill="#152946" />
    </svg>
  ),
  shapes: (
    <svg viewBox="0 0 96 72" aria-hidden="true">
      <rect x="18" y="52" width="60" height="8" rx="4" fill="#152946" />
      <rect x="26" y="41" width="44" height="9" rx="4.5" fill="#A8D8CE" />
      <rect x="31" y="30" width="34" height="9" rx="4.5" fill="#E8C78E" />
      <rect x="36" y="19" width="24" height="9" rx="4.5" fill="#F3C6C1" />
      <circle cx="48" cy="12" r="5" fill="#D5CEE8" />
    </svg>
  ),
};

export default function ToyIllustration({ icon = 'blocks', accent = 'mint' }) {
  return (
    <div className={`toy-art toy-art--${accent}`}>
      {ART_BY_ICON[icon] || ART_BY_ICON.blocks}
    </div>
  );
}
