import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getDealSourceUrl } from "@/lib/deals";
import { createAffiliateLinkForUser } from "@/lib/create-affiliate-link";
import { checkRateLimit } from "@/lib/rate-limit";

/**
 * "Mua & nhận hoàn tiền" on a deal: creates a tracked link for the CURRENT viewer (their own
 * subId) and redirects to it. Signed-out viewers go to register with the product prefilled, so
 * the link is created for them right after signup (/dashboard?paste=).
 */
export async function GET(request: Request, { params }: { params: Promise<{ dealId: string }> }) {
  const { dealId } = await params;
  const sourceUrl = await getDealSourceUrl(dealId);
  if (!sourceUrl) {
    return NextResponse.redirect(new URL("/deals", request.url));
  }

  const session = await auth();
  if (!session?.user?.id) {
    const register = new URL("/register", request.url);
    register.searchParams.set("url", sourceUrl);
    return NextResponse.redirect(register);
  }

  const limit = checkRateLimit(`deal-go:${session.user.id}`, 30, 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.redirect(new URL("/deals?error=rate_limited", request.url));
  }

  try {
    const result = await createAffiliateLinkForUser(session.user.id, sourceUrl);
    if (!result.ok) return NextResponse.redirect(new URL("/deals?error=link_unavailable", request.url));
    const destination = result.trackedUrl.startsWith("/") ? new URL(result.trackedUrl, request.url) : result.trackedUrl;
    return NextResponse.redirect(destination);
  } catch (err) {
    console.error("[deals/go] createAffiliateLinkForUser failed:", err);
    return NextResponse.redirect(new URL("/deals?error=link_unavailable", request.url));
  }
}
