import { getAffiliateProvider } from "@/lib/affiliate";
import { recordConversion } from "./record-conversion";
import { aggregateShopeeConversions, ShopeeDirectProvider, type ShopeeConversionNode } from "./shopee-direct";

export interface SyncReport {
  provider: string;
  skipped?: string;
  rows: number;
  conversions: number;
  changed: number;
  unmatched: number;
  error?: string;
}

/** Shopee keeps a conversion's status moving for weeks (return window + validation). */
const LOOKBACK_DAYS = Number(process.env.SHOPEE_SYNC_LOOKBACK_DAYS ?? 60);
const MAX_PAGES = 40;

/**
 * Pulls Shopee Affiliate's Conversion Report for the lookback window and upserts Transactions.
 * Safe to run as often as you like: recordConversion is idempotent and only notifies on change.
 */
export async function syncShopeeDirectConversions(): Promise<SyncReport> {
  const provider = getAffiliateProvider("shopee_direct");
  const report: SyncReport = { provider: "shopee_direct", rows: 0, conversions: 0, changed: 0, unmatched: 0 };
  if (!(provider instanceof ShopeeDirectProvider)) {
    return { ...report, skipped: "shopee_direct chưa được cấu hình (thiếu App ID/Secret hoặc LEGAL_COMPLIANCE_CONFIRMED)" };
  }

  const end = Math.floor(Date.now() / 1000);
  const start = end - LOOKBACK_DAYS * 24 * 3600;
  const nodes: ShopeeConversionNode[] = [];

  try {
    let scrollId: string | undefined;
    for (let page = 0; page < MAX_PAGES; page++) {
      const res = await provider.fetchConversionReport({ purchaseTimeStart: start, purchaseTimeEnd: end, scrollId });
      nodes.push(...res.nodes);
      if (!res.hasNextPage || !res.scrollId) break;
      scrollId = res.scrollId;
    }
  } catch (err) {
    return { ...report, rows: nodes.length, error: err instanceof Error ? err.message : String(err) };
  }

  report.rows = nodes.length;
  const conversions = aggregateShopeeConversions(nodes);
  report.conversions = conversions.length;
  for (const conversion of conversions) {
    const result = await recordConversion(conversion);
    if (!result.ok) report.unmatched++;
    else if (result.changed) report.changed++;
  }
  return report;
}
