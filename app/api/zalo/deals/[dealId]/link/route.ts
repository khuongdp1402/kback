import { checkRateLimit } from "@/lib/rate-limit";
import { getDealSourceUrl } from "@/lib/deals";
import { createAffiliateLinkForUser, LINK_ERROR_MESSAGES } from "@/lib/create-affiliate-link";
import { getAppPublicUrl } from "@/lib/telegram";
import { requireZaloUser, UNAUTHORIZED_BODY, zaloJson, zaloPreflight } from "@/lib/zalo/http";

export function OPTIONS(request: Request) {
  return zaloPreflight(request);
}

/** Creates the viewer's OWN cashback link for a published deal (never the admin's link). */
export async function POST(request: Request, { params }: { params: Promise<{ dealId: string }> }) {
  const user = await requireZaloUser(request);
  if (!user) return zaloJson(request, UNAUTHORIZED_BODY, { status: 401 });

  const limit = checkRateLimit(`paste-link:${user.id}`, 30, 60 * 1000);
  if (!limit.allowed) {
    return zaloJson(
      request,
      { error: "Bạn thao tác quá nhanh. Vui lòng thử lại sau ít giây." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  const { dealId } = await params;
  const sourceUrl = await getDealSourceUrl(dealId);
  if (!sourceUrl) return zaloJson(request, { error: "Deal này không còn nữa." }, { status: 404 });

  const result = await createAffiliateLinkForUser(user.id, sourceUrl);
  if (!result.ok) return zaloJson(request, { error: LINK_ERROR_MESSAGES[result.error] }, { status: 422 });

  const trackedUrl = result.trackedUrl.startsWith("/") ? `${getAppPublicUrl()}${result.trackedUrl}` : result.trackedUrl;
  return zaloJson(request, { trackedUrl, estimate: result.estimate });
}
