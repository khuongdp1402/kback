import { listDeals } from "@/lib/deals";
import { zaloJson, zaloPreflight } from "@/lib/zalo/http";

export function OPTIONS(request: Request) {
  return zaloPreflight(request);
}

/** Public "Deal hot" feed for the Mini App. ?cursor=<id> for the next page. */
export async function GET(request: Request) {
  const cursor = new URL(request.url).searchParams.get("cursor") ?? undefined;
  const deals = await listDeals({ cursor, limit: 20 });
  return zaloJson(request, deals);
}
