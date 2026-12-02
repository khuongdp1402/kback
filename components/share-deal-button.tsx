"use client";

import { useState } from "react";

/** Shares the deal PAGE (not an affiliate link) — whoever opens it buys with their own link. */
export function ShareDealButton({ url, title, compact = false }: { url: string; title: string; compact?: boolean }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, text: `${title} — mua qua KBack được hoàn tiền`, url });
        return;
      } catch {
        // cancelled → fall through to copy
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Sao chép link deal:", url);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void share()}
      aria-label="Chia sẻ deal"
      className={`inline-flex h-9 items-center justify-center rounded-full border border-border bg-surface text-xs font-semibold text-foreground hover:bg-surface-muted ${
        compact ? "w-9" : "px-4"
      }`}
    >
      {copied ? "✓" : compact ? (
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7" />
          <path d="M12 3v12" />
          <path d="m7 8 5-5 5 5" />
        </svg>
      ) : (
        "Chia sẻ"
      )}
    </button>
  );
}
