import Link from "next/link";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/"
      className={`inline-flex items-center gap-2 tracking-tight ${className}`}
      aria-label="KBack — trang chủ"
    >
      <span className="bg-brand-gradient flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
        <svg width="26" height="22" viewBox="0 0 120 100" aria-hidden="true">
          <ellipse cx="58" cy="56" rx="40" ry="32" fill="#1C1A14" />
          <rect x="44" y="26" width="24" height="6" rx="3" fill="#FCC988" />
          <circle cx="80" cy="48" r="4" fill="#FCC988" />
          <rect x="34" y="80" width="10" height="14" rx="4" fill="#1C1A14" />
          <rect x="68" y="80" width="10" height="14" rx="4" fill="#1C1A14" />
          <ellipse cx="100" cy="58" rx="9" ry="11" fill="#1C1A14" />
        </svg>
      </span>
      <span className="text-xl font-extrabold text-foreground">KBack</span>
    </Link>
  );
}
