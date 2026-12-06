import { prisma } from "@/lib/prisma";
import { PayoutManager } from "@/components/admin/payout-manager";

export default async function AdminPayoutsPage() {
  const payoutRequests = await prisma.payoutRequest.findMany({
    include: { user: { select: { name: true, email: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const gatewayDashboardUrl = process.env.KALOPAY_PUBLIC_URL?.trim() || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Yêu cầu rút tiền</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Quét VietQR tự tạo kèm đúng mã <code className="font-mono">KBP...</code> — hệ thống đối soát tự động sẽ xác nhận và đánh dấu Đã chuyển khoản.
          </p>
        </div>
        {gatewayDashboardUrl && (
          <a
            href={gatewayDashboardUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-foreground hover:bg-muted"
          >
            Mở trang đối soát ↗
          </a>
        )}
      </div>
      <PayoutManager
        initialPayouts={payoutRequests.map((p) => ({
          ...p,
          createdAt: p.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
