import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { listNotifications, markAllRead } from "@/lib/notify/list";
import { formatDate } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Mascot } from "@/components/mascot";

export default async function NotificationsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { items } = await listNotifications(session.user.id, 50);
  // Opening the page counts as reading them; the list above was fetched first so unread ones
  // still render highlighted this time.
  await markAllRead(session.user.id);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-foreground">Thông báo</h1>
      {items.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 p-8 text-center">
          <Mascot className="h-16 w-16" title="" withCoin={false} />
          <p className="text-sm text-muted-foreground">
            Chưa có thông báo. Heo Bỏ Ống sẽ báo khi đơn được ghi nhận và khi tiền hoàn về ví.
          </p>
        </Card>
      ) : (
        <Card className="divide-y divide-border overflow-hidden">
          {items.map((n) => {
            const content = (
              <div className={`p-4 ${n.readAt ? "" : "bg-brand-light/40"}`}>
                <p className="text-sm font-semibold text-foreground">{n.title}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">{n.body}</p>
                <p className="mt-1 text-xs text-muted-foreground">{formatDate(n.createdAt)}</p>
              </div>
            );
            return n.url ? (
              <Link key={n.id} href={n.url} className="block hover:bg-surface-muted">
                {content}
              </Link>
            ) : (
              <div key={n.id}>{content}</div>
            );
          })}
        </Card>
      )}
    </div>
  );
}
