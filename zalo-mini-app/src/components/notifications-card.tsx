import { useCallback, useEffect, useState } from "react";
import { Box, Button, Text, useSnackbar } from "zmp-ui";
import { api, type NotificationItem } from "../lib/api";
import { askNotificationPermission } from "../lib/open-link";

function timeAgo(iso: string) {
  const mins = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins} phút trước`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} giờ trước`;
  return new Date(iso).toLocaleDateString("vi-VN");
}

/** Recent notifications + "Bật thông báo Zalo" (requestSendNotification) on the Wallet tab. */
export function NotificationsCard() {
  const { openSnackbar } = useSnackbar();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [enabled, setEnabled] = useState(true);
  const [asking, setAsking] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api.notifications();
      setItems(data.items.slice(0, 5));
      setEnabled(data.zaloNotifyEnabled);
      if (data.unread > 0) void api.readAllNotifications().catch(() => undefined);
    } catch {
      // Non-critical: the wallet still works without notifications.
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function enable() {
    setAsking(true);
    const allowed = await askNotificationPermission();
    await api.setNotifyOptIn(allowed).catch(() => undefined);
    setEnabled(allowed);
    setAsking(false);
    openSnackbar({
      text: allowed ? "Đã bật thông báo — Heo Bỏ Ống sẽ báo khi tiền về 🐷" : "Chưa bật được thông báo (chỉ hoạt động trong Zalo)",
      type: allowed ? "success" : "warning",
    });
  }

  return (
    <Box className="kb-card">
      <Box flex justifyContent="space-between" alignItems="center">
        <Text.Title size="small">Thông báo</Text.Title>
      </Box>
      {!enabled && (
        <Box className="kb-mt8">
          <Text size="xSmall" className="kb-muted">
            Bật thông báo để biết ngay khi đơn được ghi nhận và khi tiền hoàn về ví.
          </Text>
          <Button size="small" className="kb-mt8" loading={asking} onClick={() => void enable()}>
            Bật thông báo Zalo
          </Button>
        </Box>
      )}
      {items.length === 0 ? (
        <Text size="xSmall" className="kb-muted kb-mt8">
          Chưa có thông báo nào.
        </Text>
      ) : (
        items.map((n) => (
          <div key={n.id} className={`kb-notify-item ${n.readAt ? "" : "kb-notify-unread"}`}>
            <Text size="small" bold>
              {n.title}
            </Text>
            <Text size="xSmall" className="kb-muted">
              {n.body}
            </Text>
            <Text size="xxSmall" className="kb-muted">
              {timeAgo(n.createdAt)}
            </Text>
          </div>
        ))
      )}
    </Box>
  );
}
