/**
 * "Heo Bỏ Ống" — KBack's piggy-bank mascot. Every order drops a coin into the piggy.
 * Pure inline SVG (no image request); fixed palette since it is a character, not a UI surface.
 * Keep in sync with public/icons/mascot.svg (favicon/PWA icons) and the Zalo Mini App copy.
 */
export function Mascot({
  className = "",
  withCoin = true,
  title = "Heo Bỏ Ống KBack",
}: {
  className?: string;
  withCoin?: boolean;
  title?: string;
}) {
  return (
    <svg
      viewBox="0 0 120 100"
      className={className}
      {...(title ? { role: "img", "aria-label": title } : { "aria-hidden": true })}
    >
      {withCoin && (
        <>
          <circle cx="58" cy="11" r="8" fill="#E9AE6A" stroke="#1C1A14" strokeWidth="2.5" />
          <path d="M55 8.5h6M58 6v10" stroke="#1C1A14" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
      <path d="M20 52c-9-2-10-11-4-13 4-1 6 3 3 6" fill="none" stroke="#1C1A14" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="32" y="74" width="12" height="18" rx="5" fill="#E9AE6A" stroke="#1C1A14" strokeWidth="2.5" />
      <rect x="70" y="74" width="12" height="18" rx="5" fill="#E9AE6A" stroke="#1C1A14" strokeWidth="2.5" />
      <path d="M40 30 46 13l13 13z" fill="#E9AE6A" stroke="#1C1A14" strokeWidth="2.5" strokeLinejoin="round" />
      <ellipse cx="58" cy="55" rx="40" ry="31" fill="#FCC988" stroke="#1C1A14" strokeWidth="2.5" />
      <rect x="46" y="27" width="22" height="5" rx="2.5" fill="#1C1A14" />
      <ellipse cx="99" cy="56" rx="9.5" ry="11.5" fill="#FDD9A8" stroke="#1C1A14" strokeWidth="2.5" />
      <ellipse cx="96.5" cy="53" rx="1.6" ry="2.6" fill="#1C1A14" />
      <ellipse cx="101.5" cy="59" rx="1.6" ry="2.6" fill="#1C1A14" />
      <circle cx="80" cy="45" r="3.6" fill="#1C1A14" />
      <circle cx="81.3" cy="43.7" r="1.1" fill="#fff" />
      <circle cx="84" cy="62" r="5" fill="#FF9F6E" opacity="0.55" />
      <path d="M30 50c3-8 10-13 18-14" fill="none" stroke="#FFE3BC" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
