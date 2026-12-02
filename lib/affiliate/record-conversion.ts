import { prisma } from "@/lib/prisma";
import { getMembershipStatus } from "@/lib/membership";
import { formatVnd } from "@/lib/format";
import { notifyUser } from "@/lib/notify";
import type { ConversionPayload } from "./types";

export type RecordConversionResult =
  | { ok: true; transactionId: string; changed: boolean }
  | { ok: false; error: "invalid_amount" | "click_not_found" };

/**
 * Upserts the Transaction for one normalized conversion — shared by push postbacks
 * (app/api/webhooks/affiliate) and pull syncs (lib/affiliate/shopee-direct-sync.ts).
 * Idempotent: replaying the same conversion leaves the row unchanged and sends no notification.
 */
export async function recordConversion(conversion: ConversionPayload): Promise<RecordConversionResult> {
  if (
    !Number.isFinite(conversion.orderAmount) ||
    !Number.isFinite(conversion.commissionAmount) ||
    conversion.orderAmount < 0 ||
    conversion.commissionAmount < 0
  ) {
    return { ok: false, error: "invalid_amount" };
  }

  const click = await prisma.click.findUnique({
    where: { trackingId: conversion.subId },
    include: { shop: { select: { name: true } } },
  });
  if (!click) return { ok: false, error: "click_not_found" };

  const existing = await prisma.transaction.findUnique({ where: { clickId: click.id } });

  // Once paid out from a CONFIRMED balance we never silently claw back here — an admin handles
  // late reversals. Only PENDING rows (or brand-new ones) follow the network's status.
  if (existing && existing.status !== "PENDING") {
    return { ok: true, transactionId: existing.id, changed: false };
  }

  const membership = await getMembershipStatus(click.userId);
  const baseCashbackAmount = conversion.commissionAmount;
  const cashbackAmount = Math.round(baseCashbackAmount * membership.shareRate * 100) / 100;
  const status = conversion.status;

  const unchanged =
    existing &&
    existing.status === status &&
    existing.orderAmount === conversion.orderAmount &&
    existing.baseCashbackAmount === baseCashbackAmount;
  if (existing && unchanged) {
    return { ok: true, transactionId: existing.id, changed: false };
  }

  const data = {
    orderAmount: conversion.orderAmount,
    baseCashbackAmount,
    cashbackAmount,
    status,
    externalOrderId: conversion.externalOrderId,
    confirmedAt: status === "CONFIRMED" ? new Date() : null,
  };
  const tx = existing
    ? await prisma.transaction.update({ where: { id: existing.id }, data })
    : await prisma.transaction.create({
        data: { ...data, userId: click.userId, shopId: click.shopId, clickId: click.id, memberTier: membership.tier },
      });

  const shopName = click.shop.name;
  if (!existing && status === "PENDING") {
    await notifyUser(click.userId, {
      kind: "order_tracked",
      title: "Đã ghi nhận đơn hàng 🐷",
      body: `Đơn ${shopName} ${formatVnd(conversion.orderAmount)} — dự kiến hoàn ${formatVnd(cashbackAmount)}, chờ sàn xác nhận.`,
      url: "/transactions",
    });
  } else if (status === "CONFIRMED" && existing?.status !== "CONFIRMED") {
    await notifyUser(click.userId, {
      kind: "order_confirmed",
      title: "Tiền hoàn đã về ví 💰",
      body: `+${formatVnd(cashbackAmount)} từ đơn ${shopName}. Bạn có thể rút về ngân hàng.`,
      url: "/wallet",
    });
  } else if (status === "REJECTED" && existing?.status !== "REJECTED") {
    await notifyUser(click.userId, {
      kind: "order_rejected",
      title: "Đơn không được hoàn tiền",
      body: `Sàn ${shopName} đã huỷ hoặc không ghi nhận đơn ${formatVnd(conversion.orderAmount)}.`,
      url: "/transactions",
    });
  }

  return { ok: true, transactionId: tx.id, changed: true };
}
