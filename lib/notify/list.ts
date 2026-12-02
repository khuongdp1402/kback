import { prisma } from "@/lib/prisma";

export async function listNotifications(userId: string, take = 30) {
  const [items, unread] = await Promise.all([
    prisma.userNotification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take,
      select: { id: true, kind: true, title: true, body: true, url: true, readAt: true, createdAt: true },
    }),
    countUnread(userId),
  ]);
  return { items, unread };
}

export function countUnread(userId: string) {
  return prisma.userNotification.count({ where: { userId, readAt: null } });
}

export function markAllRead(userId: string) {
  return prisma.userNotification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
}
