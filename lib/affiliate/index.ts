import { AccessTradeProvider } from "./accesstrade";
import { ShopeeDirectProvider } from "./shopee-direct";
import { RentracksProvider } from "./rentracks";
import { MockAffiliateProvider } from "./mock";
import type { AffiliateProvider } from "./types";

export type { AffiliateProvider, ConversionPayload, ConversionStatus } from "./types";

export const PROVIDER_KINDS = ["mock", "accesstrade", "shopee_direct", "rentracks"] as const;
export type ProviderKind = (typeof PROVIDER_KINDS)[number];

export function isProviderKind(value: unknown): value is ProviderKind {
  return typeof value === "string" && (PROVIDER_KINDS as readonly string[]).includes(value);
}

const cache = new Map<string, AffiliateProvider>();

function complianceConfirmed(): boolean {
  return (process.env.LEGAL_COMPLIANCE_CONFIRMED ?? "").trim() === "true";
}

/**
 * Builds a real provider from env credentials, or null when it isn't configured.
 *
 * SAFETY GUARD: real providers additionally require LEGAL_COMPLIANCE_CONFIRMED=true. This
 * prevents accidentally going live with a real affiliate network before completing the
 * compliance checklist in README.md § "Pháp lý & tuân thủ" (business registration, registering
 * as a publisher through the network rather than a personal account, e-commerce site
 * notification with the Ministry of Industry and Trade). Flip it only after that checklist is
 * actually done — not as a way to silence this guard.
 */
function buildProvider(kind: ProviderKind): AffiliateProvider | null {
  if (kind === "mock") return new MockAffiliateProvider();

  let provider: AffiliateProvider | null = null;
  if (kind === "accesstrade") {
    const apiKey = (process.env.ACCESSTRADE_API_KEY ?? "").trim();
    const baseUrl = (process.env.ACCESSTRADE_API_BASE_URL ?? "https://api.accesstrade.vn").trim();
    if (apiKey) provider = new AccessTradeProvider(apiKey, baseUrl);
  } else if (kind === "shopee_direct") {
    const appId = (process.env.SHOPEE_AFFILIATE_APP_ID ?? "").trim();
    const secret = (process.env.SHOPEE_AFFILIATE_SECRET ?? "").trim();
    const baseUrl = (process.env.SHOPEE_AFFILIATE_API_BASE_URL ?? "https://open-api.affiliate.shopee.vn").trim();
    if (appId && secret) provider = new ShopeeDirectProvider(appId, secret, baseUrl);
  } else if (kind === "rentracks") {
    const template = (process.env.RENTRACKS_LINK_TEMPLATE ?? "").trim();
    if (template) provider = new RentracksProvider(template);
  }

  if (!provider) return null;
  if (!complianceConfirmed()) {
    console.warn(
      `[affiliate] ${kind} đã có cấu hình nhưng LEGAL_COMPLIANCE_CONFIRMED chưa được bật — dùng ` +
        `MockAffiliateProvider để tránh gọi API thật trước khi hoàn tất đăng ký pháp lý. ` +
        `Xem README.md § "Pháp lý & tuân thủ".`,
    );
    return null;
  }
  return provider;
}

function defaultKind(): ProviderKind {
  const kind = (process.env.AFFILIATE_PROVIDER ?? "mock").trim();
  return isProviderKind(kind) ? kind : "mock";
}

/**
 * Resolves an AffiliateProvider. Without an argument → the global default (AFFILIATE_PROVIDER).
 * A kind that isn't configured falls back to the global default, which itself falls back to the
 * mock provider — so the app always runs end-to-end locally without any external account.
 */
export function getAffiliateProvider(kind?: string | null): AffiliateProvider {
  const requested: ProviderKind = isProviderKind(kind) ? kind : defaultKind();
  const cached = cache.get(requested);
  if (cached) return cached;

  let provider = buildProvider(requested);
  if (!provider && requested !== defaultKind()) {
    console.warn(`[affiliate] ${requested} chưa cấu hình — dùng mạng mặc định ${defaultKind()}.`);
    provider = getAffiliateProvider(defaultKind());
  }
  provider ??= new MockAffiliateProvider();
  cache.set(requested, provider);
  return provider;
}

type ShopRouting = {
  affiliateProvider: string | null;
  affiliateCampaignId: string | null;
  accessTradeCampaignId: string | null;
};

/**
 * Per-shop routing: Shop.affiliateProvider overrides the global default, e.g. Shopee →
 * rentracks / shopee_direct while every other marketplace stays on AccessTrade.
 * Returns the provider plus the campaign id that network expects.
 */
export function getProviderForShop(shop: ShopRouting): { provider: AffiliateProvider; campaignId?: string } {
  const provider = getAffiliateProvider(shop.affiliateProvider);
  const campaignId =
    provider.name === "accesstrade"
      ? (shop.accessTradeCampaignId ?? undefined)
      : (shop.affiliateCampaignId ?? undefined);
  return { provider, campaignId };
}

/** Every distinct network currently in use (default + shop overrides) — for pull-based syncs. */
export function activeProviderNames(shops: { affiliateProvider: string | null }[]): string[] {
  const names = new Set<string>([getAffiliateProvider().name]);
  for (const s of shops) names.add(getAffiliateProvider(s.affiliateProvider).name);
  return [...names];
}
