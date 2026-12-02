import { createHash } from "crypto";
import type {
  AffiliateProvider,
  ConversionPayload,
  CreateDeepLinkInput,
  CreateDeepLinkResult,
} from "./types";

/**
 * Real Shopee Affiliate Open API integration — Shopee's OWN affiliate program
 * (affiliate.shopee.vn), separate from going through AccessTrade's Shopee campaign. Useful as a
 * fallback while AccessTrade has Shopee publisher approvals paused (rolling review as of
 * 2026-05-26, no fixed end date) — this bypasses that entirely since it talks to Shopee directly.
 *
 * API shape (Vietnam endpoint):
 *   POST https://open-api.affiliate.shopee.vn/graphql
 *   Content-Type: application/json
 *   Authorization: SHA256 Credential={appId}, Timestamp={unixSeconds}, Signature={signature}
 *     where signature = hex(SHA256(appId + timestamp + rawJsonBody + secret)) — plain
 *     concatenation, no separators (matches sign() below; confirm against the API Explorer —
 *     see below — before going live)
 *
 *   Mutation to create a tracked link:
 *     mutation { generateShortLink(input: { originUrl: "...", subIds: ["..."] }) { shortLink } }
 *
 *   Conversion data comes from the Conversion Report query (polling), not a pushed webhook —
 *   Shopee does not call our server the way AccessTrade's postback does. The cron endpoint
 *   /api/cron/affiliate-sync (lib/affiliate/shopee-direct-sync.ts) polls it and reconciles rows
 *   against our Clicks via the subId set in createDeepLink.
 *
 * Getting credentials: register at https://affiliate.shopee.vn (any Shopee account + one
 * distribution channel, e.g. this website — no minimum follower count found in Shopee's public
 * terms), then find App ID / Secret under the "Open API" section of the affiliate dashboard.
 * Verify the exact request-signing format against the live API Explorer at
 * https://open-api.affiliate.shopee.vn/explorer/v2 before enabling this in production — the
 * signing scheme above is reconstructed from Shopee's other regional affiliate APIs (confirmed
 * pattern: Credential/Timestamp/Signature header, SHA256 over appId+timestamp+payload+secret)
 * and has not yet been verified against a real Vietnam account.
 *
 * Activate by setting AFFILIATE_PROVIDER=shopee_direct, SHOPEE_AFFILIATE_APP_ID,
 * SHOPEE_AFFILIATE_SECRET, and LEGAL_COMPLIANCE_CONFIRMED=true. Falls back to
 * MockAffiliateProvider otherwise (see lib/affiliate/index.ts).
 */
/**
 * Shopee sub_ids must be alphanumeric, and the report joins them with "-" in utmContent — so the
 * UUID trackingId is sent without hyphens and restored when reconciling.
 */
export function toShopeeSubId(trackingId: string): string {
  return trackingId.replace(/-/g, "");
}

export function fromShopeeSubId(subId: string): string {
  const hex = subId.toLowerCase();
  if (!/^[0-9a-f]{32}$/.test(hex)) return subId;
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export interface ShopeeConversionNode {
  purchaseTime?: number;
  conversionId?: string | number;
  utmContent?: string;
  netCommission?: string | number;
  totalCommission?: string | number;
  orders?: {
    orderId?: string | number;
    orderStatus?: string;
    items?: { actualAmount?: string | number; itemTotalCommission?: string | number }[];
  }[];
}

/**
 * Collapses report rows into one ConversionPayload per click (our Transaction is 1:1 with a
 * Click). A user may place several orders through one link: amounts/commissions of non-cancelled
 * orders are summed; status = REJECTED if every order was cancelled, CONFIRMED only when every
 * remaining order is COMPLETED, else PENDING.
 */
export function aggregateShopeeConversions(nodes: ShopeeConversionNode[]): ConversionPayload[] {
  const bySubId = new Map<string, { orderIds: string[]; amount: number; commission: number; statuses: string[] }>();

  for (const node of nodes) {
    const rawSub = (node.utmContent ?? "").split("-").find((s) => s.length > 0);
    if (!rawSub) continue;
    const subId = fromShopeeSubId(rawSub);
    const agg = bySubId.get(subId) ?? { orderIds: [], amount: 0, commission: 0, statuses: [] };

    for (const order of node.orders ?? []) {
      const status = String(order.orderStatus ?? "").toUpperCase();
      agg.statuses.push(status);
      agg.orderIds.push(String(order.orderId ?? node.conversionId ?? ""));
      if (status === "CANCELLED" || status === "INVALID") continue;
      for (const item of order.items ?? []) {
        agg.amount += Number(item.actualAmount ?? 0) || 0;
        agg.commission += Number(item.itemTotalCommission ?? 0) || 0;
      }
    }
    if (!node.orders?.length) {
      agg.commission += Number(node.netCommission ?? node.totalCommission ?? 0) || 0;
      agg.statuses.push("PENDING");
      agg.orderIds.push(String(node.conversionId ?? ""));
    }
    bySubId.set(subId, agg);
  }

  return [...bySubId.entries()].map(([subId, agg]) => {
    const live = agg.statuses.filter((s) => s !== "CANCELLED" && s !== "INVALID");
    const status: ConversionPayload["status"] =
      live.length === 0 ? "REJECTED" : live.every((s) => s === "COMPLETED") ? "CONFIRMED" : "PENDING";
    return {
      subId,
      externalOrderId: [...new Set(agg.orderIds.filter(Boolean))].join(",").slice(0, 190) || subId,
      orderAmount: Math.round(agg.amount),
      commissionAmount: Math.round(agg.commission * 100) / 100,
      status,
    };
  });
}

export class ShopeeDirectProvider implements AffiliateProvider {
  readonly name = "shopee_direct";

  constructor(
    private readonly appId: string,
    private readonly secret: string,
    private readonly baseUrl: string,
  ) {}

  private sign(payload: string, timestamp: number): string {
    const raw = `${this.appId}${timestamp}${payload}${this.secret}`;
    return createHash("sha256").update(raw).digest("hex");
  }

  private async graphql<T>(query: string, variables: Record<string, unknown>): Promise<T> {
    const body = JSON.stringify({ query, variables });
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = this.sign(body, timestamp);

    const response = await fetch(`${this.baseUrl}/graphql`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `SHA256 Credential=${this.appId}, Timestamp=${timestamp}, Signature=${signature}`,
      },
      body,
    });

    const json = (await response.json().catch(() => null)) as {
      data?: T;
      errors?: { message: string }[];
    } | null;

    if (!response.ok || json?.errors?.length) {
      throw new Error(
        `Shopee Affiliate API request failed: ${response.status} ${JSON.stringify(json?.errors ?? json)}`,
      );
    }
    if (!json?.data) {
      throw new Error("Shopee Affiliate API returned no data");
    }
    return json.data;
  }

  async createDeepLink(input: CreateDeepLinkInput): Promise<CreateDeepLinkResult> {
    const query = `
      mutation GenerateShortLink($originUrl: String!, $subIds: [String!]) {
        generateShortLink(input: { originUrl: $originUrl, subIds: $subIds }) {
          shortLink
        }
      }
    `;

    const data = await this.graphql<{ generateShortLink?: { shortLink?: string } }>(query, {
      originUrl: input.targetUrl,
      subIds: [toShopeeSubId(input.subId)],
    });

    const shortLink = data.generateShortLink?.shortLink;
    if (!shortLink) {
      throw new Error("Shopee Affiliate API: generateShortLink returned no shortLink");
    }

    return { trackedUrl: shortLink };
  }

  /**
   * One page of the Conversion Report (orders attributed to our links), newest first.
   * Field names follow Shopee's Open API GraphQL schema — confirm them in the API Explorer
   * (open-api.affiliate.shopee.vn/explorer/v2) on the first real run; unknown fields make the
   * whole query fail loudly, so a mismatch shows up in the cron response rather than silently.
   */
  async fetchConversionReport(params: {
    purchaseTimeStart: number;
    purchaseTimeEnd: number;
    scrollId?: string;
    limit?: number;
  }): Promise<{ nodes: ShopeeConversionNode[]; hasNextPage: boolean; scrollId?: string }> {
    const args = [
      `purchaseTimeStart: ${Math.floor(params.purchaseTimeStart)}`,
      `purchaseTimeEnd: ${Math.floor(params.purchaseTimeEnd)}`,
      `limit: ${params.limit ?? 500}`,
      params.scrollId ? `scrollId: ${JSON.stringify(params.scrollId)}` : null,
    ]
      .filter(Boolean)
      .join(", ");
    const query = `
      query {
        conversionReport(${args}) {
          nodes {
            purchaseTime
            conversionId
            utmContent
            netCommission
            totalCommission
            orders {
              orderId
              orderStatus
              items { actualAmount itemTotalCommission }
            }
          }
          pageInfo { hasNextPage scrollId }
        }
      }
    `;
    const data = await this.graphql<{
      conversionReport?: { nodes?: ShopeeConversionNode[]; pageInfo?: { hasNextPage?: boolean; scrollId?: string } };
    }>(query, {});
    return {
      nodes: data.conversionReport?.nodes ?? [],
      hasNextPage: Boolean(data.conversionReport?.pageInfo?.hasNextPage),
      scrollId: data.conversionReport?.pageInfo?.scrollId,
    };
  }

  /**
   * Parses one generic conversion row (used by manual imports / tests). The cron sync uses
   * aggregateShopeeConversions() instead, since one click can produce several Shopee orders.
   */
  parseConversionPayload(raw: unknown): ConversionPayload | null {
    if (!raw || typeof raw !== "object") return null;
    const row = raw as Record<string, unknown>;

    const subId = row.subId ?? row.sub_id;
    const externalOrderId = row.orderId ?? row.order_id ?? row.conversionId;
    const orderAmount = Number(row.orderAmount ?? row.order_amount ?? 0);
    const commissionAmount = Number(row.commission ?? row.netCommission ?? row.net_commission ?? 0);
    const rawStatus = String(row.status ?? row.conversionStatus ?? "").toLowerCase();

    if (typeof subId !== "string" || typeof externalOrderId !== "string") return null;
    return this.normalize(fromShopeeSubId(subId), externalOrderId, orderAmount, commissionAmount, rawStatus);
  }

  private normalize(
    subId: string,
    externalOrderId: string,
    orderAmount: number,
    commissionAmount: number,
    rawStatus: string,
  ): ConversionPayload {

    const status =
      rawStatus === "valid" || rawStatus === "confirmed" || rawStatus === "completed"
        ? "CONFIRMED"
        : rawStatus === "invalid" || rawStatus === "rejected" || rawStatus === "cancelled"
          ? "REJECTED"
          : "PENDING";

    return { subId, externalOrderId, orderAmount, commissionAmount, status };
  }
}
