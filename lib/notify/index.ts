import { prisma } from "@/lib/prisma";
import { sendZaloNotification } from "./zalo";

export type NotificationKind = "order_tracked" | "order_confirmed" | "order_rejected" | "payout_update";

export interface NotificationInput {
  kind: NotificationKind;
  title: string;
  body: string;
  /** In-app path, e.g. "/wallet". */
  url?: string;
}

/**
 * Notifies a user: always stores an in-app notification (web + Mini App list it), then tries the
 * Zalo channel for users who signed in via the Mini App and accepted requestSendNotification().
 * Never throws — a failed notification must not break order/payout processing.
 */
export async function notifyUser(userId: string, input: NotificationInput): Promise<void> {
  try {
    const notification = await prisma.userNotification.create({ data: { userId, ...input } });

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { zaloUserId: true, zaloNotifyOptInAt: true },
    });
    if (!user?.zaloUserId || !user.zaloNotifyOptInAt) return;

    const zaloStatus = await sendZaloNotification(user.zaloUserId, input);
    await prisma.userNotification.update({ where: { id: notification.id }, data: { zaloStatus } });
  } catch (err) {
    console.error("[notify] failed:", err);
  }
}
