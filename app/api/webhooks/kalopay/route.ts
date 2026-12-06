import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { extractKalopayPayoutCodes, verifyKalopayHmacSignature } from "@/lib/payout/kalopay";
import { notifyUser } from "@/lib/notify";
import { formatVnd } from "@/lib/format";

export const dynamic = "force-dynamic";

interface SepayRulePayload {
  id?: number;
  gateway?: string;
  accountNumber?: string;
  code?: string | null;
  content?: string;
  description?: string;
  transferType?: "in" | "out";
  transferAmount?: number;
  referenceCode?: string;
  isTest?: boolean;
}

interface KalopayV1EventPayload {
  id?: string;
  type?: string;
  livemode?: boolean;
  data?: {
    payment?: {
      id?: string;
      status?: string;
      amount?: number;
      amount_received?: number;
      order_ref?: string;
      code?: string;
    };
  };
}

/**
 * Receives signed webhooks from our self-hosted payment reconciliation gateway:
 * 1. Debit webhook rule (`X-SePay-Signature` + `X-SePay-Timestamp`, signed with
 *    `KALOPAY_RULE_WEBHOOK_SECRET`): fired on outgoing payout transfers containing a `KBP...`
 *    payout code -> auto-marks `PayoutRequest` as `PAID`.
 * 2. API v1 payment events (`X-KaloPay-Signature` + `X-KaloPay-Timestamp`, signed with
 *    `KALOPAY_WEBHOOK_SECRET`): acknowledged for future inbound payment flows.
 */
export async function POST(request: Request) {
  const rawBody = await request.text();

  const kalopaySig = request.headers.get("x-kalopay-signature");
  const kalopayTs = request.headers.get("x-kalopay-timestamp");
  const ruleSig = request.headers.get("x-sepay-signature");
  const ruleTs = request.headers.get("x-sepay-timestamp");

  // 1) Kalo Pay API v1 webhook (`X-KaloPay-Signature`)
  if (kalopaySig) {
    const appSecret = (process.env.KALOPAY_WEBHOOK_SECRET ?? "").trim();
    if (
      !verifyKalopayHmacSignature({
        secret: appSecret,
        rawBody,
        timestampHeader: kalopayTs,
        signatureHeader: kalopaySig,
      })
    ) {
      return NextResponse.json({ error: "Invalid Kalo Pay v1 signature" }, { status: 401 });
    }

    const evt = JSON.parse(rawBody) as KalopayV1EventPayload;
    return NextResponse.json({
      ok: true,
      channel: "kalopay_v1",
      eventId: evt.id ?? null,
      type: evt.type ?? null,
    });
  }

  // 2) Kalo Pay Debit Rule webhook (`X-SePay-Signature`)
  const ruleSecret = (process.env.KALOPAY_RULE_WEBHOOK_SECRET ?? "").trim();
  if (
    !verifyKalopayHmacSignature({
      secret: ruleSecret,
      rawBody,
      timestampHeader: ruleTs,
      signatureHeader: ruleSig,
    })
  ) {
    return NextResponse.json({ error: "Invalid Kalo Pay rule signature" }, { status: 401 });
  }

  let payload: SepayRulePayload;
  try {
    payload = JSON.parse(rawBody) as SepayRulePayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  // Always acknowledge test deliveries from Kalo Pay dashboard without modifying real payouts.
  if (payload.isTest) {
    return NextResponse.json({ ok: true, ignored: "test_event" });
  }

  if (payload.transferType !== "out") {
    return NextResponse.json({ ok: true, ignored: "not_debit" });
  }

  const transferAmount = Number(payload.transferAmount ?? 0);
  const candidates = extractKalopayPayoutCodes(
    [payload.code, payload.content, payload.description].filter(Boolean).join(" "),
  );

  if (candidates.length === 0) {
    return NextResponse.json({ ok: true, matched: false, reason: "no_kbp_code" });
  }

  const payout = await prisma.payoutRequest.findFirst({
    where: {
      providerRef: { in: candidates },
      status: { in: ["PENDING", "APPROVED"] },
    },
  });

  if (!payout) {
    return NextResponse.json({ ok: true, matched: false, codes: candidates });
  }

  if (transferAmount < Math.round(payout.amount)) {
    return NextResponse.json({
      ok: true,
      matched: false,
      reason: "amount_less_than_payout",
      expected: payout.amount,
      received: transferAmount,
    });
  }

  const bankRef = payload.referenceCode?.trim() || `KPG-${payload.id ?? "unknown"}`;
  const updated = await prisma.payoutRequest.updateMany({
    where: {
      id: payout.id,
      status: { in: ["PENDING", "APPROVED"] },
    },
    data: {
      status: "PAID",
      note: `Tự động đối soát (${bankRef})`,
    },
  });

  if (updated.count > 0) {
    await notifyUser(payout.userId, {
      kind: "payout_update",
      title: "Tiền rút đã chuyển khoản thành công",
      body: `KBack đã chuyển ${formatVnd(payout.amount)} tới ${payout.bankName} (${payout.bankAccountNumber}). Mã đối soát: ${payout.providerRef}.`,
      url: "/wallet",
    });
  }

  return NextResponse.json({
    ok: true,
    matched: true,
    payoutId: payout.id,
    providerRef: payout.providerRef,
    bankRef,
  });
}
