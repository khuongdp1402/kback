import crypto from "crypto";
import type { CreatePayoutInput, CreatePayoutResult, PayoutProvider, PayoutState } from "./types";

const DIGITS = "123456789";
const CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const MAX_WEBHOOK_SKEW_SEC = 300;

/**
 * Generates a bank-safe KBack payout transfer memo code: `KBP` + 1 digit + 7 unambiguous chars
 * (e.g. `KBP7F3K2A9M`). Starts with a digit right after `KBP` so Kalo Pay Gateway's email parser
 * extracts it cleanly as `order_id`, and survives bank memo normalisation (strip spaces/diacritics).
 */
export function generateKalopayPayoutCode(): string {
  const bytes = crypto.randomBytes(8);
  let out = "KBP" + DIGITS[bytes[0] % DIGITS.length];
  for (let i = 1; i < 8; i += 1) {
    out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return out;
}

/**
 * Extracts normalized `KBP<digit><alphanum>` payout reference codes from a bank transfer memo.
 */
export function extractKalopayPayoutCodes(text: string | null | undefined): string[] {
  if (!text) return [];
  const normalized = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "D")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");

  const matches = normalized.match(/KBP[0-9][A-Z0-9]{5,12}/g);
  return matches ? Array.from(new Set(matches)) : [];
}

/**
 * Verifies Kalo Pay Gateway HMAC-SHA256 webhook signature (`sha256=HMAC(secret, "<ts>.<rawBody>")`)
 * with constant-time comparison and ±300s timestamp replay protection.
 */
export function verifyKalopayHmacSignature(params: {
  secret: string;
  rawBody: string;
  timestampHeader: string | null;
  signatureHeader: string | null;
}): boolean {
  const { secret, rawBody, timestampHeader, signatureHeader } = params;
  if (!secret || !timestampHeader || !signatureHeader) return false;

  const ts = Number(timestampHeader.trim());
  if (!Number.isFinite(ts) || Math.abs(Date.now() / 1000 - ts) > MAX_WEBHOOK_SKEW_SEC) {
    return false;
  }

  const expected =
    "sha256=" + crypto.createHmac("sha256", secret).update(`${timestampHeader.trim()}.${rawBody}`).digest("hex");
  const received = signatureHeader.trim();
  if (received.length !== expected.length) return false;

  return crypto.timingSafeEqual(Buffer.from(received, "utf8"), Buffer.from(expected, "utf8"));
}

/**
 * Self-hosted payment gateway payout provider — zero third-party payment provider dependency.
 *
 * Flow:
 * 1. User requests payout -> KBack assigns unique transfer memo code (`KBP...`) as `providerRef`
 *    and keeps the request `PENDING` for admin disbursement.
 * 2. Admin scans the self-hosted VietQR code on `/admin/payouts` using their banking app (amount,
 *    recipient account, and `KBP...` memo are pre-filled).
 * 3. Self-hosted reconciliation gateway detects the debit transaction and sends a signed HMAC
 *    webhook to `POST /api/webhooks/kalopay`, which automatically marks the payout `PAID` and
 *    notifies the user.
 */
export class KalopayPayoutProvider implements PayoutProvider {
  readonly name = "kalopay";

  async createPayout(_input: CreatePayoutInput): Promise<CreatePayoutResult> {
    return {
      providerRef: generateKalopayPayoutCode(),
      state: "PENDING",
    };
  }

  async checkPayoutStatus(_providerRef: string): Promise<PayoutState> {
    return "PENDING";
  }
}

/**
 * Optional v1 API client for self-hosted inbound VietQR payments (`POST /v1/payments`).
 */
export async function createKalopayInboundPayment(input: {
  amount: number;
  orderRef: string;
  description?: string;
  returnUrl?: string;
  idempotencyKey?: string;
  metadata?: Record<string, string>;
}) {
  const baseUrl = (process.env.KALOPAY_API_BASE_URL ?? "").trim().replace(/\/+$/, "");
  const apiKey = (process.env.KALOPAY_API_KEY ?? "").trim();
  if (!baseUrl || !apiKey) {
    throw new Error("KALOPAY_API_BASE_URL / KALOPAY_API_KEY chưa được cấu hình");
  }

  const res = await fetch(`${baseUrl}/v1/payments`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      ...(input.idempotencyKey ? { "Idempotency-Key": input.idempotencyKey } : {}),
    },
    body: JSON.stringify({
      amount: Math.round(input.amount),
      order_ref: input.orderRef,
      description: input.description,
      return_url: input.returnUrl,
      metadata: input.metadata,
    }),
  });

  if (!res.ok) {
    throw new Error(`Kalo Pay API error ${res.status}: ${await res.text()}`);
  }
  return res.json();
}
