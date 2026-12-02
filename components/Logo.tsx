export function CartO({ size = 40, color = "currentColor", bg = "transparent" }: { size?: number; color?: string; bg?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="40" fill={bg} stroke={color} strokeWidth="14" />
      <path d="M30 36h7l6 26h22l5-18H40" fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M45 50h20" stroke={color} strokeWidth="5" strokeLinecap="round" />
      <circle cx="46" cy="70" r="4.5" fill={color} />
      <circle cx="62" cy="70" r="4.5" fill={color} />
    </svg>
  );
}

export function Logo({ light = false, size = 32 }: { light?: boolean; size?: number }) {
  const color = light ? "#ffffff" : "var(--teal)";
  return (
    <span className="logo" style={{ color, fontSize: size }}>
      NEXD
      <CartO size={size * 1.02} color={color} />
    </span>
  );
}
