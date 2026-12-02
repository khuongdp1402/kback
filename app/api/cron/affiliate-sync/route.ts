import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { syncShopeeDirectConversions } from "@/lib/affiliate/shopee-direct-sync";

export const dynamic = "force-dynamic";

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return process.env.NODE_ENV !== "production";
  const header = request.headers.get("authorization")?.trim() ?? "";
  const token = header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
  const a = Buffer.from(token);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Pull-based conversion syncs for networks without push postbacks (today: Shopee direct).
 * Called every 30 minutes by the `cron` service in docker-compose.yml:
 *   POST /api/cron/affiliate-sync   Authorization: Bearer <CRON_SECRET>
 */
async function handle(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const shopee = await syncShopeeDirectConversions();
  const failed = Boolean(shopee.error);
  return NextResponse.json({ ok: !failed, reports: [shopee] }, { status: failed ? 502 : 200 });
}

export const GET = handle;
export const POST = handle;
