import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { listNotifications, markAllRead } from "@/lib/notify/list";
import { requireZaloUser, UNAUTHORIZED_BODY, zaloJson, zaloPreflight } from "@/lib/zalo/http";

export function OPTIONS(request: Request) {
  return zaloPreflight(request);
}

/** Notification list + unread count + whether Zalo push is enabled for this user. */
export async function GET(request: Request) {
  const user = await requireZaloUser(request);
  if (!user) return zaloJson(request, UNAUTHORIZED_BODY, { status: 401 });
  const data = await listNotifications(user.id);
  return zaloJson(request, { ...data, zaloNotifyEnabled: Boolean(user.zaloNotifyOptInAt) });
}

const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("read_all") }),
  /** Result of requestSendNotification() in the Mini App. */
  z.object({ action: z.literal("opt_in"), allowed: z.boolean() }),
]);

export async function POST(request: Request) {
  const user = await requireZaloUser(request);
  if (!user) return zaloJson(request, UNAUTHORIZED_BODY, { status: 401 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return zaloJson(request, { error: "Dữ liệu không hợp lệ" }, { status: 400 });

  if (parsed.data.action === "read_all") {
    await markAllRead(user.id);
  } else {
    await prisma.user.update({
      where: { id: user.id },
      data: { zaloNotifyOptInAt: parsed.data.allowed ? new Date() : null },
    });
  }
  return zaloJson(request, { ok: true });
}
