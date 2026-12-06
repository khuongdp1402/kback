import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const bankSchema = z.object({
  bankName: z.string().trim().min(1, "Vui lòng chọn ngân hàng").max(80),
  bankAccountNumber: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9]{4,32}$/, "Số tài khoản không hợp lệ"),
  bankAccountName: z.string().trim().min(2, "Tên chủ tài khoản không hợp lệ").max(100),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { bankName: true, bankAccountNumber: true, bankAccountName: true },
  });

  return NextResponse.json({
    savedBank:
      user?.bankName && user?.bankAccountNumber
        ? {
            bankName: user.bankName,
            bankAccountNumber: user.bankAccountNumber,
            bankAccountName: user.bankAccountName ?? "",
          }
        : null,
  });
}

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = bankSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" },
      { status: 400 },
    );
  }

  const { bankName, bankAccountNumber, bankAccountName } = parsed.data;
  const updated = await prisma.user.update({
    where: { id: session.user.id },
    data: { bankName, bankAccountNumber, bankAccountName },
    select: { bankName: true, bankAccountNumber: true, bankAccountName: true },
  });

  return NextResponse.json({ savedBank: updated });
}
