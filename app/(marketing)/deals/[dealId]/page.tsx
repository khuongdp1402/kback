import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDeal } from "@/lib/deals";
import { ShareDealButton } from "@/components/share-deal-button";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ dealId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { dealId } = await params;
  const deal = await getDeal(dealId).catch(() => null);
  if (!deal) return { title: "Deal không tồn tại — KBack" };
  const description = `${deal.note ? `${deal.note} · ` : ""}Mua trên ${deal.shopName} qua KBack, hoàn ${deal.rateFrom}%.`;
  return {
    title: `${deal.name} — KBack`,
    description,
    openGraph: { title: deal.name, description, images: [deal.imageUrl], url: deal.shareUrl },
  };
}

export default async function DealPage({ params }: Props) {
  const { dealId } = await params;
  const deal = await getDeal(dealId);
  if (!deal) notFound();

  return (
    <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <Link href="/deals" className="text-sm font-medium text-brand hover:underline">
        ← Tất cả deal
      </Link>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <div className="overflow-hidden rounded-3xl bg-brand-light">
          {/* eslint-disable-next-line @next/next/no-img-element -- product images come from uploads or remote AI/CDN hosts */}
          <img src={deal.imageUrl} alt={deal.name} className="aspect-square w-full object-cover" />
        </div>
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">
            {deal.shopEmoji} {deal.shopName}
          </p>
          <h1 className="text-2xl font-bold text-foreground">{deal.name}</h1>
          {deal.note && <p className="font-semibold text-brand">{deal.note}</p>}
          {deal.description && <p className="text-sm text-muted-foreground">{deal.description}</p>}
          <div className="rounded-2xl bg-brand-light/60 p-4">
            <p className="font-display tabular-nums text-2xl font-semibold text-accent">Hoàn {deal.rateFrom}%</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Mức hạng Thành viên · {deal.settlement} · tiền “chờ duyệt” có thể bị huỷ nếu sàn không xác nhận đơn
            </p>
          </div>
          <div className="flex gap-2">
            <a
              href={`/deals/${deal.id}/go`}
              className="inline-flex h-11 flex-1 items-center justify-center rounded-full bg-brand px-5 text-sm font-semibold text-on-brand hover:bg-brand-dark"
            >
              Mua & nhận hoàn tiền
            </a>
            <ShareDealButton url={deal.shareUrl} title={deal.name} />
          </div>
          <p className="text-xs text-muted-foreground">
            Mỗi người bấm “Mua” nhận link hoàn tiền của riêng mình. Thanh toán ngay sau khi mở link, đừng mở
            link sản phẩm khác xen giữa.
          </p>
        </div>
      </div>
    </section>
  );
}
