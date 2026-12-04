import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getWalletSummary } from "@/lib/wallet";
import { getMembershipStatus } from "@/lib/membership";
import { userCashbackRate } from "@/lib/cashback-rate";
import { formatVnd, formatDate } from "@/lib/format";
import { Card, GoldCard, Badge } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";
import { Mascot } from "@/components/mascot";
import { statusLabel, statusTone } from "@/lib/transaction-status";
import { PasteLinkForm } from "@/components/paste-link-form";
import { DealCard } from "@/components/deal-card";
import { listDeals } from "@/lib/deals";
import { getCommissionStats } from "@/lib/stats/commission-stats";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ paste?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }
  const userId = session.user.id;
  const { paste } = await searchParams;
  // Link pasted on the landing page before signup — auto-create the cashback link for it.
  const initialPasteUrl =
    typeof paste === "string" && /^https?:\/\//i.test(paste) ? paste.slice(0, 2048) : undefined;

  const [wallet, membership, recentTransactions, shops, deals, monthStats] = await Promise.all([
    getWalletSummary(userId),
    getMembershipStatus(userId),
    prisma.transaction.findMany({
      where: { userId },
      include: { shop: true },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.shop.findMany({ orderBy: { cashbackRate: "desc" } }),
    listDeals({ limit: 4 }),
    getCommissionStats(userId, "month"),
  ]);

  const firstName = session.user.name?.split(" ").pop() ?? "bạn";

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-light">
          <Mascot className="h-11 w-11" title="" />
        </span>
        <div>
          <h1 className="text-xl font-bold text-foreground">Chào {firstName} 👋</h1>
          <p className="text-sm text-muted-foreground">Hạng {membership.label} · nhận {Math.round(membership.shareRate * 100)}% hoa hồng</p>
        </div>
      </div>

      {/* Balance */}
      <GoldCard className="p-5">
        <p className="text-sm font-medium text-[#3a2a05]/80">Số dư có thể rút</p>
        <p className="font-display tabular-nums mt-1 text-4xl font-semibold text-[#2b1e04]">
          {formatVnd(wallet.availableBalance)}
        </p>
        <div className="mt-4 flex items-end justify-between gap-4">
          <div className="text-sm">
            <p className="text-[#3a2a05]/70">Đang chờ sàn xác nhận</p>
            <p className="font-display tabular-nums font-semibold text-[#2b1e04]">
              {formatVnd(wallet.pendingBalance)}
            </p>
          </div>
          <Link
            href="/wallet"
            className="inline-flex h-10 items-center rounded-full bg-[#2b1e04] px-5 text-sm font-semibold text-white hover:bg-black"
          >
            Rút tiền
          </Link>
        </div>
      </GoldCard>

      {/* Month stats */}
      <Link
        href="/stats"
        className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-4 hover:bg-surface-muted"
      >
        <div>
          <p className="text-xs text-muted-foreground">Tháng này</p>
          <p className="font-display tabular-nums text-lg font-semibold text-money">
            +{formatVnd(monthStats.total)}
          </p>
        </div>
        <span className="text-sm font-semibold text-brand-text">Xem thống kê</span>
      </Link>

      {/* Paste link */}
      <Card className="p-5">
        <h2 className="font-semibold text-foreground">Dán link, nhận hoàn tiền</h2>
        <p className="mb-3 mt-0.5 text-xs text-muted-foreground">
          Trong app sàn: Chia sẻ → Sao chép liên kết → dán vào đây.
        </p>
        <PasteLinkForm initialUrl={initialPasteUrl} />
      </Card>

      {/* Shops */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Mua qua sàn</h2>
          <Link href="/shops" className="text-sm font-medium text-brand hover:underline">
            Tất cả
          </Link>
        </div>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {shops.map((shop) => (
            <Link
              key={shop.id}
              href={`/api/affiliate/redirect/${shop.slug}`}
              className="flex flex-col items-center gap-1.5 rounded-2xl border border-border bg-surface p-3 text-center transition-shadow hover:shadow-md"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-light text-xl font-bold text-brand">
                {shop.name.charAt(0).toUpperCase()}
              </span>
              <span className="text-xs font-semibold text-foreground">{shop.name}</span>
              <span className="font-display tabular-nums text-xs font-semibold text-brand">
                {userCashbackRate(shop.cashbackRate, membership.shareRate)}%
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* Deals */}
      {deals.items.length > 0 && (
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-foreground">🔥 Deal hot hôm nay</h2>
            <Link href="/deals" className="text-sm font-medium text-brand hover:underline">
              Xem tất cả
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {deals.items.map((deal) => (
              <DealCard key={deal.id} deal={deal} />
            ))}
          </div>
        </div>
      )}

      {/* Recent orders */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Đơn gần đây</h2>
          <Link href="/transactions" className="text-sm font-medium text-brand hover:underline">
            Xem tất cả
          </Link>
        </div>

        {recentTransactions.length === 0 ? (
          <Card className="flex flex-col items-center gap-3 p-8 text-center">
            <Mascot className="h-16 w-16" title="" />
            <p className="text-sm text-muted-foreground">
              Heo đất còn trống! Dán link sản phẩm ở trên để nhận đồng hoàn tiền đầu tiên.
            </p>
            <LinkButton href="/shops" size="sm">
              Chọn sàn mua sắm
            </LinkButton>
          </Card>
        ) : (
          <Card className="divide-y divide-border overflow-hidden">
            {recentTransactions.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between gap-4 p-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-light text-sm font-bold text-brand">{tx.shop.name.charAt(0).toUpperCase()}</span>
                  <div>
                    <p className="text-sm font-medium text-foreground">{tx.shop.name}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(tx.createdAt)}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-display tabular-nums text-sm font-semibold text-accent">
                    +{formatVnd(tx.cashbackAmount)}
                  </p>
                  <Badge tone={statusTone(tx.status)}>{statusLabel(tx.status)}</Badge>
                </div>
              </div>
            ))}
          </Card>
        )}
      </div>
    </div>
  );
}
