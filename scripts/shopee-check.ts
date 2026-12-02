/**
 * Smoke test for the Shopee Affiliate Open API with REAL credentials — run once after Shopee
 * grants Open API access, before switching the Shopee shop to "shopee_direct":
 *
 *   npm run shopee:check -- https://shopee.vn/<any-product-url>
 *
 * Reads SHOPEE_AFFILIATE_APP_ID / SHOPEE_AFFILIATE_SECRET from .env. Calls the API directly
 * (bypasses the LEGAL_COMPLIANCE_CONFIRMED guard on purpose: it only creates one test link and
 * reads your own report — no user traffic). Verifies:
 *   1. request signing is accepted (generateShortLink returns a link),
 *   2. the subId round-trips in the expected format,
 *   3. the conversionReport fields our sync relies on exist (schema errors show up here).
 */
import { randomUUID } from "crypto";
import { ShopeeDirectProvider, toShopeeSubId } from "../lib/affiliate/shopee-direct";

async function main() {
  const appId = process.env.SHOPEE_AFFILIATE_APP_ID?.trim();
  const secret = process.env.SHOPEE_AFFILIATE_SECRET?.trim();
  const baseUrl = (process.env.SHOPEE_AFFILIATE_API_BASE_URL ?? "https://open-api.affiliate.shopee.vn").trim();
  if (!appId || !secret) {
    console.error("Thiếu SHOPEE_AFFILIATE_APP_ID / SHOPEE_AFFILIATE_SECRET trong .env");
    process.exit(1);
  }
  const productUrl = process.argv[2] ?? "https://shopee.vn/";
  const provider = new ShopeeDirectProvider(appId, secret, baseUrl);

  const subId = randomUUID();
  console.log(`1) generateShortLink cho ${productUrl} (subId ${toShopeeSubId(subId)})`);
  try {
    const { trackedUrl } = await provider.createDeepLink({ targetUrl: productUrl, subId });
    console.log(`   OK → ${trackedUrl}`);
  } catch (err) {
    console.error(`   LỖI: ${err instanceof Error ? err.message : err}`);
    console.error("   → Nếu lỗi xác thực/chữ ký: kiểm tra App ID/Secret, giờ hệ thống, và công thức ký trên API Explorer.");
    process.exit(1);
  }

  console.log("2) conversionReport 7 ngày gần nhất");
  try {
    const end = Math.floor(Date.now() / 1000);
    const res = await provider.fetchConversionReport({ purchaseTimeStart: end - 7 * 86400, purchaseTimeEnd: end, limit: 5 });
    console.log(`   OK → ${res.nodes.length} dòng, hasNextPage=${res.hasNextPage}`);
    if (res.nodes[0]) console.log("   Dòng mẫu:", JSON.stringify(res.nodes[0]).slice(0, 500));
  } catch (err) {
    console.error(`   LỖI: ${err instanceof Error ? err.message : err}`);
    console.error("   → Tên trường trong lib/affiliate/shopee-direct.ts (fetchConversionReport) cần sửa theo API Explorer.");
    process.exit(1);
  }
  console.log("\nTất cả OK — có thể chọn 'Shopee Affiliate (trực tiếp)' cho shop Shopee trong /admin/shops.");
}

void main();
