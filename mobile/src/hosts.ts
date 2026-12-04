import Constants from "expo-constants";

// Override via app.json "extra.kbackUrl" for local dev against a tunneled dev server.
export const KBACK_URL: string =
  (Constants.expoConfig?.extra?.kbackUrl as string | undefined) ??
  "https://kback.store";

const KBACK_HOST = (() => {
  try {
    return new URL(KBACK_URL).hostname;
  } catch {
    return "";
  }
})();

// Hosts that open inside the WebView (KBack itself and AccessTrade's tracking redirect chain).
// Everything else (merchant sites) opens in the system browser/app; never render a merchant
// checkout inside the WebView.
export const IN_APP_HOSTS = [
  ...(KBACK_HOST ? [KBACK_HOST] : []),
  "go.isclix.com",
  "shorten.asia",
  "click.accesstrade.vn",
];

export function isInAppHost(url: string): boolean {
  try {
    const { hostname } = new URL(url);
    return IN_APP_HOSTS.some((h) => hostname === h || hostname.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

// Marketplace hosts for the clipboard banner. Copied from lib/link-detect.ts (DOMAIN_RULES);
// keep in sync by hand. TikTok Shop is disabled there, so it is disabled here too.
export const MARKETPLACE_RULES: { pattern: RegExp; label: string }[] = [
  { pattern: /(^|\.)shopeefood\.vn$/i, label: "ShopeeFood" },
  { pattern: /(^|\.)shopee\.(vn|com)$/i, label: "Shopee" },
  { pattern: /(^|\.)shp\.ee$/i, label: "Shopee" },
  { pattern: /(^|\.)lazada\.(vn|com)$/i, label: "Lazada" },
  { pattern: /(^|\.)tiki\.vn$/i, label: "Tiki" },
];

export function detectMarketplace(url: string): string | null {
  try {
    const { hostname, protocol } = new URL(url);
    if (protocol !== "http:" && protocol !== "https:") return null;
    return MARKETPLACE_RULES.find((r) => r.pattern.test(hostname))?.label ?? null;
  } catch {
    return null;
  }
}
