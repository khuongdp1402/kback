// Commission statistics by period. All calendar math is fixed UTC+7 (Vietnam).

export type StatsPeriod = "day" | "week" | "month" | "year" | "all";

const PERIODS: StatsPeriod[] = ["day", "week", "month", "year", "all"];

export function parsePeriod(v: unknown): StatsPeriod {
  return PERIODS.includes(v as StatsPeriod) ? (v as StatsPeriod) : "month";
}

export interface StatsTx {
  createdAt: Date;
  status: "PENDING" | "CONFIRMED" | "REJECTED" | "EXPIRED";
  cashbackAmount: number;
  shopId: string;
  shopName: string;
}

export interface RecentTx {
  id: string;
  shopName: string;
  orderAmount: number;
  cashbackAmount: number;
  status: StatsTx["status"];
  createdAt: Date;
}

export interface CommissionStats {
  period: StatsPeriod;
  from: Date;
  to: Date;
  total: number;
  confirmed: number;
  pending: number;
  cancelled: number;
  orderCount: number;
  changePct: number | null;
  buckets: { label: string; confirmed: number; pending: number }[];
  byShop: { shopId: string; name: string; amount: number }[];
}

const VN_OFFSET_MS = 7 * 3600_000;
const DAY_MS = 24 * 3600_000;

/** Shift so that UTC getters return Vietnam wall-clock fields. */
function vn(d: Date): Date {
  return new Date(d.getTime() + VN_OFFSET_MS);
}

/** Real instant for VN wall-clock midnight of (y, m, d); overflow normalizes. */
function vnMidnight(y: number, m: number, d: number): Date {
  return new Date(Date.UTC(y, m, d) - VN_OFFSET_MS);
}

export function periodRange(
  period: StatsPeriod,
  now: Date,
  firstTxAt?: Date,
): { from: Date; to: Date; prevFrom?: Date; prevTo?: Date } {
  const r = rawPeriodRange(period, now, firstTxAt);
  if (!r.prevFrom || !r.prevTo) return r;
  // Compare like with like: previous period only up to the same elapsed span, clamped to its end.
  const elapsed = Math.min(now.getTime(), r.to.getTime()) - r.from.getTime();
  const prevTo = new Date(Math.min(r.prevFrom.getTime() + elapsed, r.prevTo.getTime()));
  return { ...r, prevTo };
}

function rawPeriodRange(
  period: StatsPeriod,
  now: Date,
  firstTxAt?: Date,
): { from: Date; to: Date; prevFrom?: Date; prevTo?: Date } {
  const n = vn(now);
  const y = n.getUTCFullYear();
  const m = n.getUTCMonth();
  const d = n.getUTCDate();
  switch (period) {
    case "day":
      return {
        from: vnMidnight(y, m, d),
        to: vnMidnight(y, m, d + 1),
        prevFrom: vnMidnight(y, m, d - 1),
        prevTo: vnMidnight(y, m, d),
      };
    case "week": {
      const sinceMon = (n.getUTCDay() + 6) % 7;
      const mon = d - sinceMon;
      return {
        from: vnMidnight(y, m, mon),
        to: vnMidnight(y, m, mon + 7),
        prevFrom: vnMidnight(y, m, mon - 7),
        prevTo: vnMidnight(y, m, mon),
      };
    }
    case "month":
      return {
        from: vnMidnight(y, m, 1),
        to: vnMidnight(y, m + 1, 1),
        prevFrom: vnMidnight(y, m - 1, 1),
        prevTo: vnMidnight(y, m, 1),
      };
    case "year":
      return {
        from: vnMidnight(y, 0, 1),
        to: vnMidnight(y + 1, 0, 1),
        prevFrom: vnMidnight(y - 1, 0, 1),
        prevTo: vnMidnight(y, 0, 1),
      };
    case "all": {
      if (!firstTxAt) return { from: vnMidnight(y, 0, 1), to: vnMidnight(y, 0, 1) };
      return {
        from: vnMidnight(vn(firstTxAt).getUTCFullYear(), 0, 1),
        to: vnMidnight(y + 1, 0, 1),
      };
    }
  }
}

const WEEK_LABELS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

function makeBuckets(period: StatsPeriod, from: Date, to: Date): { label: string; confirmed: number; pending: number }[] {
  const mk = (label: string) => ({ label, confirmed: 0, pending: 0 });
  switch (period) {
    case "day":
      return [0, 4, 8, 12, 16, 20].map((h) => mk(`${h}h`));
    case "week":
      return WEEK_LABELS.map(mk);
    case "month": {
      const days = Math.round((to.getTime() - from.getTime()) / DAY_MS);
      const count = days > 28 ? 5 : 4;
      return Array.from({ length: count }, (_, i) => mk(`Tuần ${i + 1}`));
    }
    case "year":
      return Array.from({ length: 12 }, (_, i) => mk(`T${i + 1}`));
    case "all": {
      const first = vn(from).getUTCFullYear();
      const last = vn(new Date(to.getTime() - 1)).getUTCFullYear();
      if (to.getTime() <= from.getTime()) return [];
      return Array.from({ length: last - first + 1 }, (_, i) => mk(String(first + i)));
    }
  }
}

function bucketIndex(period: StatsPeriod, t: Date, from: Date): number {
  const v = vn(t);
  switch (period) {
    case "day":
      return Math.floor(v.getUTCHours() / 4);
    case "week":
      return (v.getUTCDay() + 6) % 7;
    case "month":
      return Math.floor((v.getUTCDate() - 1) / 7);
    case "year":
      return v.getUTCMonth();
    case "all":
      return v.getUTCFullYear() - vn(from).getUTCFullYear();
  }
}

export function summarize(
  txs: StatsTx[],
  period: StatsPeriod,
  now: Date,
  prevTotal?: number,
): CommissionStats {
  let firstTxAt: Date | undefined;
  if (period === "all") {
    for (const t of txs) if (!firstTxAt || t.createdAt < firstTxAt) firstTxAt = t.createdAt;
  }
  const { from, to } = periodRange(period, now, firstTxAt);
  const buckets = makeBuckets(period, from, to);
  const shops = new Map<string, { shopId: string; name: string; amount: number }>();
  let confirmed = 0;
  let pending = 0;
  let cancelled = 0;
  let orderCount = 0;

  for (const t of txs) {
    if (t.createdAt < from || t.createdAt >= to) continue;
    orderCount++;
    if (t.status === "REJECTED" || t.status === "EXPIRED") {
      cancelled += t.cashbackAmount;
      continue;
    }
    const b = buckets[bucketIndex(period, t.createdAt, from)];
    if (t.status === "CONFIRMED") {
      confirmed += t.cashbackAmount;
      if (b) b.confirmed += t.cashbackAmount;
    } else {
      pending += t.cashbackAmount;
      if (b) b.pending += t.cashbackAmount;
    }
    const s = shops.get(t.shopId) ?? { shopId: t.shopId, name: t.shopName, amount: 0 };
    s.amount += t.cashbackAmount;
    shops.set(t.shopId, s);
  }

  const total = confirmed + pending;
  const changePct =
    period !== "all" && prevTotal ? Math.round(((total - prevTotal) / prevTotal) * 100) : null;

  return {
    period,
    from,
    to,
    total,
    confirmed,
    pending,
    cancelled,
    orderCount,
    changePct,
    buckets,
    byShop: [...shops.values()].sort((a, b) => b.amount - a.amount),
  };
}

export async function getCommissionStats(
  userId: string,
  period: StatsPeriod,
  now: Date = new Date(),
): Promise<CommissionStats & { recent: RecentTx[] }> {
  const { prisma } = await import("../prisma");

  let firstTxAt: Date | undefined;
  if (period === "all") {
    const first = await prisma.transaction.findFirst({
      where: { userId },
      orderBy: { createdAt: "asc" },
      select: { createdAt: true },
    });
    firstTxAt = first?.createdAt;
  }
  const { from, to, prevFrom, prevTo } = periodRange(period, now, firstTxAt);

  const [rows, prev] = await Promise.all([
    prisma.transaction.findMany({
      where: { userId, createdAt: { gte: from, lt: to } },
      include: { shop: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prevFrom && prevTo
      ? prisma.transaction.aggregate({
          where: {
            userId,
            status: { in: ["CONFIRMED", "PENDING"] },
            createdAt: { gte: prevFrom, lt: prevTo },
          },
          _sum: { cashbackAmount: true },
        })
      : Promise.resolve(null),
  ]);

  const txs: StatsTx[] = rows.map((r) => ({
    createdAt: r.createdAt,
    status: r.status,
    cashbackAmount: r.cashbackAmount,
    shopId: r.shopId,
    shopName: r.shop.name,
  }));

  const stats = summarize(txs, period, now, prev?._sum.cashbackAmount ?? undefined);
  const recent: RecentTx[] = rows.slice(0, 5).map((r) => ({
    id: r.id,
    shopName: r.shop.name,
    orderAmount: r.orderAmount,
    cashbackAmount: r.cashbackAmount,
    status: r.status,
    createdAt: r.createdAt,
  }));
  return { ...stats, recent };
}
