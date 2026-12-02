/**
 * "Bé Heo" — KBack's piggy-bank mascot. Copy of components/mascot.tsx in the web app
 * (the Mini App is a separate build, so it can't import from there). Keep both in sync.
 */
export function Mascot({
  size = 64,
  withCoin = true,
  title = "Bé Heo KBack",
  className,
}: {
  size?: number;
  withCoin?: boolean;
  title?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      {...(title ? { role: "img", "aria-label": title } : { "aria-hidden": true })}
    >
      <rect x="16" y="50" width="9" height="9" rx="3.5" fill="#f48fb1" />
      <rect x="39" y="50" width="9" height="9" rx="3.5" fill="#f48fb1" />
      <path d="M15 24 L12.5 11 L25.5 18 Z" fill="#f06292" strokeLinejoin="round" />
      <path d="M49 24 L51.5 11 L38.5 18 Z" fill="#f06292" strokeLinejoin="round" />
      <ellipse cx="32" cy="36" rx="22.5" ry="20" fill="#ffb3c8" />
      <ellipse cx="25" cy="27" rx="9" ry="5" fill="#ffffff" opacity="0.28" />
      <rect x="26.5" y="17.6" width="11" height="2.8" rx="1.4" fill="#c2185b" opacity="0.6" />
      <circle cx="23.5" cy="31" r="2.7" fill="#3b1f2b" />
      <circle cx="40.5" cy="31" r="2.7" fill="#3b1f2b" />
      <circle cx="24.5" cy="30" r="0.95" fill="#ffffff" />
      <circle cx="41.5" cy="30" r="0.95" fill="#ffffff" />
      <ellipse cx="17.5" cy="38" rx="3.4" ry="2.1" fill="#f06292" opacity="0.45" />
      <ellipse cx="46.5" cy="38" rx="3.4" ry="2.1" fill="#f06292" opacity="0.45" />
      <ellipse cx="32" cy="40" rx="8.2" ry="6" fill="#f48fb1" />
      <ellipse cx="29" cy="40" rx="1.6" ry="2.3" fill="#c2185b" />
      <ellipse cx="35" cy="40" rx="1.6" ry="2.3" fill="#c2185b" />
      <path d="M28 48.2 q4 2.8 8 0" stroke="#3b1f2b" strokeWidth="1.7" fill="none" strokeLinecap="round" />
      {withCoin && (
        <g>
          <circle cx="32" cy="8.5" r="7" fill="#f7c948" stroke="#c9961c" strokeWidth="1.6" />
          <path d="M32 5 v7" stroke="#c9961c" strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="29.6" cy="6.2" r="1.1" fill="#fff6d6" />
        </g>
      )}
    </svg>
  );
}
