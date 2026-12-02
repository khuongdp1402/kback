import type {
  AffiliateProvider,
  ConversionPayload,
  CreateDeepLinkInput,
  CreateDeepLinkResult,
} from "./types";

/**
 * Rentracks Vietnam (rentracks.com.vn) — publisher network with a dedicated API for cashback /
 * loyalty apps and an explicit "Coupon/Deal Cashback/Loyalty" traffic type at signup.
 *
 * Rentracks' link format, sub-id parameter and postback fields are NOT public — they are handed
 * out by the Affiliate Manager after the account is approved. So instead of guessing, this
 * provider is driven by configuration:
 *
 *   RENTRACKS_LINK_TEMPLATE  tracked-link template with placeholders:
 *       {url}        URL-encoded destination (product page)
 *       {subId}      our Click.trackingId — Rentracks must echo it back in the postback
 *       {campaignId} Shop.affiliateCampaignId (Rentracks campaign / advertiser id)
 *     e.g. "https://<link-host-from-AM>/?adv={campaignId}&url={url}&uid={subId}"
 *
 *   Postback: point Rentracks at
 *       https://kback.store/api/webhooks/affiliate?provider=rentracks&secret=<AFFILIATE_WEBHOOK_SECRET>
 *     GET (query string) and POST (JSON / form) are both accepted. Field names default to the
 *     common ones below and can be overridden once the AM sends the real spec:
 *       RENTRACKS_PB_SUBID   (default tries uid, sub_id, subid, sub1)
 *       RENTRACKS_PB_ORDER   (default tries order_id, transaction_id, conversion_id)
 *       RENTRACKS_PB_AMOUNT  (default tries order_value, sale_amount, amount, price)
 *       RENTRACKS_PB_COMMISSION (default tries commission, reward, payout)
 *       RENTRACKS_PB_STATUS  (default tries status, state)
 *
 * If Rentracks gives an API for deep links instead of a template, implement it in
 * createDeepLink below — nothing else in the app needs to change.
 */
export class RentracksProvider implements AffiliateProvider {
  readonly name = "rentracks";

  constructor(private readonly linkTemplate: string) {}

  async createDeepLink(input: CreateDeepLinkInput): Promise<CreateDeepLinkResult> {
    if (this.linkTemplate.includes("{campaignId}") && !input.campaignId) {
      throw new Error(
        "Rentracks: shop chưa có affiliateCampaignId — nhập campaign id Rentracks trong /admin/shops.",
      );
    }
    const trackedUrl = this.linkTemplate
      .replaceAll("{url}", encodeURIComponent(input.targetUrl))
      .replaceAll("{subId}", encodeURIComponent(input.subId))
      .replaceAll("{campaignId}", encodeURIComponent(input.campaignId ?? ""));
    return { trackedUrl };
  }

  parseConversionPayload(raw: unknown): ConversionPayload | null {
    if (!raw || typeof raw !== "object") return null;
    const body = raw as Record<string, unknown>;

    const pick = (envName: string, fallbacks: string[]): unknown => {
      const configured = process.env[envName]?.trim();
      const keys = configured ? [configured] : fallbacks;
      for (const k of keys) {
        if (body[k] !== undefined && body[k] !== null && body[k] !== "") return body[k];
      }
      return undefined;
    };

    const subId = pick("RENTRACKS_PB_SUBID", ["uid", "sub_id", "subid", "sub1", "subId"]);
    const externalOrderId = pick("RENTRACKS_PB_ORDER", ["order_id", "transaction_id", "conversion_id", "orderId"]);
    const orderAmount = Number(pick("RENTRACKS_PB_AMOUNT", ["order_value", "sale_amount", "amount", "price"]) ?? 0);
    const commissionAmount = Number(pick("RENTRACKS_PB_COMMISSION", ["commission", "reward", "payout"]) ?? 0);
    const rawStatus = String(pick("RENTRACKS_PB_STATUS", ["status", "state"]) ?? "").toLowerCase();

    if (typeof subId !== "string" || externalOrderId === undefined) return null;
    if (!Number.isFinite(orderAmount) || !Number.isFinite(commissionAmount)) return null;

    const status: ConversionPayload["status"] = ["approved", "approve", "confirmed", "valid", "1", "success"].includes(rawStatus)
      ? "CONFIRMED"
      : ["rejected", "reject", "cancelled", "canceled", "denied", "invalid", "2", "-1"].includes(rawStatus)
        ? "REJECTED"
        : "PENDING";

    return { subId, externalOrderId: String(externalOrderId), orderAmount, commissionAmount, status };
  }
}
