import Link from "next/link";
import type { DealItem } from "@/lib/deals";
import { ShareDealButton } from "@/components/share-deal-button";

export function DealCard({ deal, priority = false }: { deal: DealItem; priority?: boolean }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface">
      <Link href={`/deals/${deal.id}`} className="relative block aspect-square bg-brand-light">
        {/* eslint-disable-next-line @next/next/no-img-element -- product images come from uploads or remote AI/CDN hosts */}
        <img
          src={deal.imageUrl}
          alt={deal.name}
          loading={priority ? "eager" : "lazy"}
          className="h-full w-full object-cover"
        />
        <span className="absolute left-2 top-2 rounded-full bg-surface/95 px-2 py-0.5 text-xs font-semibold text-foreground shadow-sm">
          {deal.shopEmoji} {deal.shopName}
        </span>
      </Link>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        {deal.note && <p className="text-xs font-semibold text-brand">{deal.note}</p>}
        <Link href={`/deals/${deal.id}`} className="line-clamp-2 text-sm font-medium text-foreground hover:underline">
          {deal.name}
        </Link>
        <p className="font-display tabular-nums text-sm font-semibold text-accent">Hoàn {deal.rateFrom}%</p>
        <div className="mt-auto flex gap-2 pt-1">
          <a
            href={`/deals/${deal.id}/go`}
            className="inline-flex h-9 flex-1 items-center justify-center rounded-full bg-brand px-3 text-xs font-semibold text-on-brand hover:bg-brand-dark"
          >
            Mua & hoàn tiền
          </a>
          <ShareDealButton url={deal.shareUrl} title={deal.name} compact />
        </div>
      </div>
    </article>
  );
}
