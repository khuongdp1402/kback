import type { Metadata } from "next";
import Link from "next/link";
import { listDeals } from "@/lib/deals";
import { DealCard } from "@/components/deal-card";
import { Mascot } from "@/components/mascot";

export const metadata: Metadata = {
  title: "Deal hot — KBack",
  description: "Deal ngon trên Shopee, Lazada, Tiki, TikTok Shop — mua qua KBack được hoàn tiền.",
};

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  link_unavailable: "Deal này tạm thời chưa tạo được link hoàn tiền. Bạn thử lại sau nhé.",
  rate_limited: "Bạn thao tác hơi nhanh, chờ vài giây rồi thử lại nhé.",
};

export default async function DealsPage({
  searchParams,
}: {
  searchParams: Promise<{ cursor?: string; error?: string }>;
}) {
  const { cursor, error } = await searchParams;
  let deals: Awaited<ReturnType<typeof listDeals>> = { items: [], nextCursor: undefined };
  try {
    deals = await listDeals({ cursor, limit: 24 });
  } catch (err) {
    console.error("[deals] failed to load:", err);
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex items-center gap-3">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-light">
          <Mascot className="h-12 w-12" title="" />
        </span>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Deal hot</h1>
          <p className="text-sm text-muted-foreground">
            Bé Heo chọn deal ngon mỗi ngày. Bấm “Mua & hoàn tiền” để nhận link hoàn tiền của riêng bạn.
          </p>
        </div>
      </div>

      {error && ERRORS[error] && (
        <p className="mt-6 rounded-xl bg-brand-light px-4 py-3 text-sm text-brand-dark">{ERRORS[error]}</p>
      )}

      {deals.items.length === 0 ? (
        <div className="mt-10 flex flex-col items-center gap-3 text-center">
          <Mascot className="h-20 w-20" title="" withCoin={false} />
          <p className="text-muted-foreground">Chưa có deal nào — quay lại sau nhé!</p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {deals.items.map((deal, i) => (
            <DealCard key={deal.id} deal={deal} priority={i < 4} />
          ))}
        </div>
      )}

      {deals.nextCursor && (
        <div className="mt-8 text-center">
          <Link
            href={`/deals?cursor=${deals.nextCursor}`}
            className="inline-flex h-10 items-center rounded-full border border-border px-5 text-sm font-semibold text-foreground hover:bg-surface-muted"
          >
            Xem thêm deal
          </Link>
        </div>
      )}
    </section>
  );
}
