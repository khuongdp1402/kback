import type { NotificationInput } from "./index";

/**
 * Zalo push channel — deliberately a configurable stub for now.
 *
 * Sending a message into a user's Zalo needs a verified business Official Account (OA) linked to
 * the Mini App, plus either:
 *   - OA messages (user must follow the OA; addressed by the OA-scoped user id, which is NOT the
 *     same id as the Mini App's app-scoped zaloUserId — the mapping comes from Zalo's APIs), or
 *   - ZNS (Zalo Notification Service): paid per message, pre-approved templates, addressed by
 *     phone number (needs the phone-number permission in the Mini App).
 * Which one, and the exact endpoint/template ids, are decided when the OA exists — so until
 * ZALO_NOTIFY_WEBHOOK_URL is set we only record "skipped". The in-app notification is stored
 * regardless.
 *
 * ZALO_NOTIFY_WEBHOOK_URL lets you plug in any sender (your own OA/ZNS worker, an automation
 * tool…) without touching this code: it receives POST { zaloUserId, kind, title, body, url } with
 * header Authorization: Bearer <ZALO_NOTIFY_WEBHOOK_SECRET>.
 */
export async function sendZaloNotification(zaloUserId: string, input: NotificationInput): Promise<string> {
  const endpoint = process.env.ZALO_NOTIFY_WEBHOOK_URL?.trim();
  if (!endpoint) return "skipped:not_configured";

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.ZALO_NOTIFY_WEBHOOK_SECRET?.trim() ?? ""}`,
      },
      body: JSON.stringify({ zaloUserId, ...input }),
      signal: AbortSignal.timeout(8000),
    });
    return res.ok ? "sent" : `failed:http_${res.status}`;
  } catch (err) {
    return `failed:${err instanceof Error ? err.name : "error"}`;
  }
}
