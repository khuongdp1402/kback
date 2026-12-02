import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { getAffiliateProvider } from "@/lib/affiliate";
import { recordConversion } from "@/lib/affiliate/record-conversion";

function safeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function verifyAffiliateWebhookAuth(request: Request, providerName: string): boolean {
  const expectedSecret = process.env.AFFILIATE_WEBHOOK_SECRET?.trim();
  if (!expectedSecret) {
    // Allow unauthenticated calls only in non-production or mock mode for local development.
    return process.env.NODE_ENV !== "production" || providerName === "mock";
  }

  const headerSecret = request.headers.get("x-webhook-secret")?.trim();
  if (headerSecret && safeEquals(headerSecret, expectedSecret)) return true;

  const authHeader = request.headers.get("authorization")?.trim();
  if (authHeader?.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token && safeEquals(token, expectedSecret)) return true;
  }

  const querySecret = new URL(request.url).searchParams.get("secret")?.trim();
  if (querySecret && safeEquals(querySecret, expectedSecret)) return true;

  return false;
}

/** Query params (minus our own control params) merged under the body — some networks only send GET. */
async function readPayload(request: Request): Promise<Record<string, unknown> | null> {
  const query: Record<string, unknown> = {};
  new URL(request.url).searchParams.forEach((value, key) => {
    if (key !== "secret" && key !== "provider") query[key] = value;
  });
  if (request.method === "GET") return query;

  const type = request.headers.get("content-type") ?? "";
  let body: unknown = null;
  if (type.includes("application/x-www-form-urlencoded") || type.includes("multipart/form-data")) {
    const form = await request.formData().catch(() => null);
    if (form) body = Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));
  } else {
    body = await request.json().catch(() => null);
  }
  if (body && typeof body === "object" && !Array.isArray(body)) return { ...query, ...(body as object) };
  return Object.keys(query).length > 0 ? query : null;
}

/**
 * Inbound postback endpoint for affiliate networks. One URL per network:
 *   https://<domain>/api/webhooks/affiliate?provider=accesstrade&secret=<AFFILIATE_WEBHOOK_SECRET>
 *   https://<domain>/api/webhooks/affiliate?provider=rentracks&secret=<AFFILIATE_WEBHOOK_SECRET>
 * (or header `X-Webhook-Secret`). Without ?provider= the global AFFILIATE_PROVIDER parses it.
 * Shopee direct has no push postback — see /api/cron/affiliate-sync.
 */
async function handle(request: Request) {
  const providerParam = new URL(request.url).searchParams.get("provider");
  const provider = getAffiliateProvider(providerParam);

  if (!verifyAffiliateWebhookAuth(request, provider.name)) {
    return NextResponse.json({ error: "Unauthorized webhook request" }, { status: 401 });
  }

  const conversion = provider.parseConversionPayload(await readPayload(request));
  if (!conversion) {
    return NextResponse.json({ error: "Payload không hợp lệ" }, { status: 400 });
  }

  const result = await recordConversion(conversion);
  if (!result.ok) {
    return result.error === "click_not_found"
      ? NextResponse.json({ error: "Không tìm thấy click tương ứng" }, { status: 404 })
      : NextResponse.json({ error: "Giá trị giao dịch không hợp lệ" }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}

export const GET = handle;
export const POST = handle;
