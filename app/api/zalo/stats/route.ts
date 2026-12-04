import { getCommissionStats, parsePeriod } from "@/lib/stats/commission-stats";
import { requireZaloUser, UNAUTHORIZED_BODY, zaloJson, zaloPreflight } from "@/lib/zalo/http";

export function OPTIONS(request: Request) {
  return zaloPreflight(request);
}

/** Commission stats for the Mini App "Thống kê" tab. ?period=day|week|month|year|all (default month). */
export async function GET(request: Request) {
  const user = await requireZaloUser(request);
  if (!user) return zaloJson(request, UNAUTHORIZED_BODY, { status: 401 });

  const period = parsePeriod(new URL(request.url).searchParams.get("period"));
  const stats = await getCommissionStats(user.id, period);

  return zaloJson(request, {
    ...stats,
    from: stats.from.toISOString(),
    to: stats.to.toISOString(),
    recent: stats.recent.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
  });
}
