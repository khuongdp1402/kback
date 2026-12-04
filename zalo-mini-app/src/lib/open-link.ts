import { followOA, openOutApp, openPostFeed, openWebview, requestSendNotification } from "zmp-sdk/apis";

/**
 * Shares a deal PAGE to the user's Zalo Nhật ký (timeline). Never share an affiliate link:
 * friends who open the page get their own cashback link. Falls back to copying the URL.
 */
export async function shareDealToZalo(deal: { shareUrl: string; name: string; imageUrl: string; note: string }) {
  try {
    await openPostFeed({
      type: "link",
      data: {
        link: deal.shareUrl,
        title: deal.name,
        thumb: deal.imageUrl,
        description: deal.note || "Mua qua KBack được hoàn tiền",
      },
    });
    return "shared" as const;
  } catch {
    return (await copyText(deal.shareUrl)) ? ("copied" as const) : ("failed" as const);
  }
}

/**
 * Asks Zalo for permission to send this user notifications via the Mini App's OA.
 * Returns true when accepted. Outside Zalo (browser dev) it always fails → false.
 */
export async function askNotificationPermission(): Promise<boolean> {
  try {
    await requestSendNotification();
    const oaId = import.meta.env.VITE_ZALO_OA_ID;
    if (oaId) await followOA({ id: oaId }).catch(() => undefined);
    return true;
  } catch {
    return false;
  }
}

/**
 * Opens the tracked affiliate link. Inside Zalo we use the documented openWebview (full screen);
 * marketplace universal links (Shopee/Lazada/TikTok) can then hand off to the merchant's own app.
 * Outside Zalo (browser dev) we fall back to window.open.
 */
export async function openTrackedLink(url: string) {
  try {
    await openWebview({ url, config: { style: "normal" } });
  } catch {
    window.open(url, "_blank", "noopener");
  }
}

/** Secondary action: open in the system browser so the marketplace app can take over. */
export async function openInBrowser(url: string) {
  try {
    await openOutApp({ url });
  } catch {
    await openTrackedLink(url);
  }
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const el = document.createElement("textarea");
    el.value = text;
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(el);
    return ok;
  }
}

export async function readClipboardUrl(): Promise<string | null> {
  try {
    const text = await navigator.clipboard.readText();
    const match = text.match(/https?:\/\/\S+/i);
    return match?.[0] ?? null;
  } catch {
    return null;
  }
}

/** Opens a KBack web page (Điều khoản, Chính sách bảo mật…) in the Zalo webview. */
export async function openKbackPage(path: string) {
  const base = (import.meta.env.VITE_KBACK_API_URL || "https://kback.store").replace(/\/+$/, "");
  await openTrackedLink(`${base}${path}`);
}
