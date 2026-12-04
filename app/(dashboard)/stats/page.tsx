import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getCommissionStats, parsePeriod, type StatsPeriod } from "@/lib/stats/commission-stats";
import { formatVnd, formatDate, shopInitial } from "@/lib/format";
import { statusLabel, statusTone } from "@/lib/transaction-status";
import { Badge } from "@/components/ui/card";
import { Mascot } from "@/components/mascot";
import { PeriodTabs } from "@/components/stats/period-tabs";
import { StackedBars } from "@/components/stats/stacked-bars";

export const metadata = { title: "Thống kê hoàn tiền" };

const PERIOD_LABEL: Record<StatsPeriod, string> = {
  day: "hôm nay",
  week: "tuần này",
  month: "tháng này",
  year: "năm nay",
  all: "từ khi tham gia",
};
const PREV_LABEL: Partial<Record<StatsPeriod, string>> = {
  day: "cùng kỳ hôm qua",
  week: "cùng kỳ tuần trước",
  month: "cùng kỳ tháng trước",
  year: "cùng kỳ năm trước",
};
const UNIT_LABEL: Record<StatsPeriod, string> = {
  day: "giờ",
  week: "ngày",
  month: "tuần",
  year: "tháng",
  all: "năm",
};

const panel = "rounded-3xl border border-border bg-surface p-5 sm:p-6";

export default async function StatsPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const { period: rawPeriod } = await searchParams;
  const period = parsePeriod(rawPeriod);
  const stats = await getCommissionStats(session.user.id, period);
  const label = PERIOD_LABEL[period];

  const shopMax = Math.max(1, ...stats.byShop.map((s) => s.amount));
  const change =
    stats.changePct === null
      ? null
      : `${stats.changePct >= 0 ? "+" : ""}${stats.changePct}% so với ${PREV_LABEL[period]}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Thống kê hoàn tiền
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Tiền hoàn bạn nhận theo thời gian đặt đơn
          </p>
        </div>
        <PeriodTabs current={period} />
      </div>

      {stats.orderCount === 0 ? (
        <div className={`${panel} flex flex-col items-center gap-3 py-10 text-center`}>
          <Mascot className="h-20 w-20" title="" />
          <p className="text-sm text-muted-foreground">
            Chưa có đơn nào trong {label}. Dán link sản phẩm để bắt đầu.
          </p>
          <Link href="/dashboard" className="text-sm font-semibold text-brand-text hover:underline">
            Dán link ngay
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3.5">
            <div className="flex flex-col gap-1.5 rounded-[20px] bg-brand-gradient p-5 text-on-brand">
              <span className="text-[13px] font-semibold">Tổng hoàn {label}</span>
              <span className="text-3xl font-extrabold tabular-nums">{formatVnd(stats.total)}</span>
              <span className="text-[13px]">
                {stats.orderCount} đơn{change ? ` · ${change}` : ""}
              </span>
            </div>
            <Kpi label="Đã duyệt" value={stats.confirmed} note="Rút được" dot="bg-money" valueClass="text-money" />
            <Kpi label="Chờ duyệt" value={stats.pending} note="Sàn đang đối soát" dot="bg-brand" valueClass="text-foreground" />
            <Kpi label="Bị huỷ" value={stats.cancelled} note="Đơn trả/huỷ" dot="bg-danger" valueClass="text-danger" />
          </div>

          <section className={`${panel} space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-foreground">Tiền hoàn theo {UNIT_LABEL[period]}</h2>
              <div className="flex gap-4 text-[13px] text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-[3px] bg-foreground" />
                  Đã duyệt
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-[3px] bg-brand-gradient" />
                  Chờ duyệt
                </span>
              </div>
            </div>
            <StackedBars buckets={stats.buckets} />
          </section>

          <div className="flex flex-wrap gap-5">
            <section className={`${panel} flex-[1_1_320px] space-y-3.5`}>
              <h2 className="text-lg font-bold text-foreground">Theo cửa hàng</h2>
              {stats.byShop.length === 0 ? (
                <p className="text-sm text-muted-foreground">Chưa có hoàn tiền hợp lệ.</p>
              ) : (
                stats.byShop.map((s) => (
                  <div key={s.shopId} className="space-y-1.5">
                    <div className="flex justify-between text-sm">
                      <span className="font-semibold text-foreground">{s.name}</span>
                      <span className="font-bold tabular-nums text-foreground">{formatVnd(s.amount)}</span>
                    </div>
                    <div className="h-2 rounded-full bg-surface-muted">
                      <div
                        className="h-2 rounded-full bg-brand-strong"
                        style={{ width: `${(s.amount / shopMax) * 100}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </section>

            <section className={`${panel} flex-[1_1_360px]`}>
              <h2 className="mb-2 text-lg font-bold text-foreground">Đơn gần đây</h2>
              {stats.recent.map((tx) => (
                <div key={tx.id} className="flex items-center gap-3 border-b border-border py-2.5 last:border-b-0">
                  <span className="flex h-[38px] w-[38px] items-center justify-center rounded-xl bg-surface-muted font-extrabold text-foreground">
                    {shopInitial(tx.shopName)}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-semibold text-foreground">
                      {tx.shopName} · {formatVnd(tx.orderAmount)}
                    </span>
                    <span className="text-xs text-muted-foreground">{formatDate(tx.createdAt)}</span>
                  </span>
                  <span className="flex flex-col items-end gap-1">
                    <span className="text-sm font-bold tabular-nums text-foreground">
                      +{formatVnd(tx.cashbackAmount)}
                    </span>
                    <Badge tone={statusTone(tx.status)} className="!px-2 !py-0.5 !text-[11px] !font-bold">
                      {statusLabel(tx.status)}
                    </Badge>
                  </span>
                </div>
              ))}
            </section>
          </div>
        </>
      )}

      <p className="text-xs text-muted-foreground">
        “Chờ duyệt” có thể thay đổi hoặc bị huỷ nếu sàn không xác nhận đơn. Chỉ số dư “Đã duyệt” mới rút được.
      </p>
    </div>
  );
}

function Kpi({
  label,
  value,
  note,
  dot,
  valueClass,
}: {
  label: string;
  value: number;
  note: string;
  dot: string;
  valueClass: string;
}) {
  return (
    <div className="flex flex-col gap-1.5 rounded-[20px] border border-border bg-surface p-5">
      <span className="flex items-center gap-2 text-[13px] font-semibold text-muted-foreground">
        <span className={`h-2 w-2 rounded-full ${dot}`} />
        {label}
      </span>
      <span className={`text-2xl font-extrabold tabular-nums ${valueClass}`}>{formatVnd(value)}</span>
      <span className="text-[13px] text-muted-foreground">{note}</span>
    </div>
  );
}
