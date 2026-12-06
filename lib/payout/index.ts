import { KalopayPayoutProvider } from "./kalopay";
import { MockPayoutProvider } from "./mock";
import { VietQRPayoutProvider } from "./vietqr";
import type { PayoutProvider } from "./types";

export type { PayoutProvider, BankInfo, PayoutState } from "./types";

let cached: PayoutProvider | null = null;

/**
 * Resolves the active PayoutProvider from environment configuration.
 * - "kalopay": self-hosted Kalo Pay Gateway (VietQR + IMAP debit reconciliation webhook). Safe to
 *   enable immediately because admin still scans & confirms each bank transfer in Timo Bank app.
 * - "vietqr": third-party autonomous bank transfer API (requires credentials + LEGAL_COMPLIANCE_CONFIRMED=true).
 * - "mock": default demo simulator.
 */
export function getPayoutProvider(): PayoutProvider {
  if (cached) return cached;

  const kind = (process.env.PAYOUT_PROVIDER ?? "mock").trim().toLowerCase();
  if (kind === "kalopay") {
    cached = new KalopayPayoutProvider();
    return cached;
  }

  const clientId = (process.env.VIETQR_CLIENT_ID ?? "").trim();
  const apiKey = (process.env.VIETQR_API_KEY ?? "").trim();
  const baseUrl = (process.env.VIETQR_API_BASE_URL ?? "https://api.vietqr.io").trim();
  const complianceConfirmed = (process.env.LEGAL_COMPLIANCE_CONFIRMED ?? "").trim() === "true";

  if (kind === "vietqr" && clientId && apiKey && complianceConfirmed) {
    cached = new VietQRPayoutProvider(clientId, apiKey, baseUrl);
  } else {
    if (kind === "vietqr" && clientId && apiKey && !complianceConfirmed) {
      console.warn(
        "[payout] PAYOUT_PROVIDER=vietqr nhưng LEGAL_COMPLIANCE_CONFIRMED chưa được bật — " +
          "dùng MockPayoutProvider để tránh chuyển tiền thật trước khi hoàn tất đăng ký pháp " +
          'lý. Xem README.md § "Pháp lý & tuân thủ".',
      );
    }
    cached = new MockPayoutProvider();
  }

  return cached;
}
