import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/require-admin";
import { buildVietQrPayload, findVietnamBank } from "@/lib/payout/vietqr-payload";
import { generateKalopayPayoutCode } from "@/lib/payout/kalopay";

export const dynamic = "force-dynamic";

/**
 * Self-hosted VietQR PNG generator for admin cashback disbursements (`/admin/payouts`).
 * Encodes recipient's bank BIN + account number + exact amount + KBP transfer memo so the admin
 * can scan directly with Timo Bank app and let Kalo Pay Gateway auto-reconcile the debit email.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ payoutId: string }> },
) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Không có quyền" }, { status: 403 });
  }

  const { payoutId } = await params;
  let payout = await prisma.payoutRequest.findUnique({ where: { id: payoutId } });
  if (!payout) {
    return NextResponse.json({ error: "Không tìm thấy yêu cầu rút tiền" }, { status: 404 });
  }

  const bank = findVietnamBank(payout.bankName);
  if (!bank) {
    return NextResponse.json(
      { error: `Ngân hàng "${payout.bankName}" chưa hỗ trợ mã BIN VietQR tự động` },
      { status: 422 },
    );
  }

  // Ensure older/manual payout requests also get a KBP code so Kalo Pay Gateway can auto-match them.
  let memo = payout.providerRef?.trim();
  if (!memo || !/^KBP[0-9]/i.test(memo)) {
    memo = generateKalopayPayoutCode();
    payout = await prisma.payoutRequest.update({
      where: { id: payout.id },
      data: { providerRef: memo },
    });
  }

  const payload = buildVietQrPayload({
    bankBin: bank.bin,
    accountNumber: payout.bankAccountNumber,
    amount: Math.round(payout.amount),
    memo,
  });

  const png = await QRCode.toBuffer(payload, {
    type: "png",
    width: 320,
    margin: 2,
    errorCorrectionLevel: "M",
  });

  return new NextResponse(new Uint8Array(png), {
    status: 200,
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "no-store",
      "X-KaloPay-Memo": memo,
    },
  });
}
