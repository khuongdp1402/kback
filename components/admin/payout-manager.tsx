"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatVnd, formatDate } from "@/lib/format";
import { payoutStatusLabel, payoutStatusTone } from "@/lib/transaction-status";

interface PayoutRequest {
  id: string;
  amount: number;
  status: string;
  bankName: string;
  bankAccountNumber: string;
  bankAccountName: string;
  providerRef?: string | null;
  note?: string | null;
  createdAt: string;
  user: { name: string; email: string };
}

export function PayoutManager({ initialPayouts }: { initialPayouts: PayoutRequest[] }) {
  const router = useRouter();
  const [payouts, setPayouts] = useState(initialPayouts);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [openQrId, setOpenQrId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function updateStatus(id: string, status: string) {
    setUpdatingId(id);
    const res = await fetch(`/api/admin/payouts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setUpdatingId(null);
    if (res.ok) {
      const data = await res.json();
      setPayouts((prev) => prev.map((p) => (p.id === id ? { ...p, ...data.payoutRequest } : p)));
      if (status === "PAID" || status === "REJECTED") {
        setOpenQrId((cur) => (cur === id ? null : cur));
      }
      router.refresh();
    }
  }

  async function copyMemo(id: string, memo: string) {
    try {
      await navigator.clipboard.writeText(memo);
      setCopiedId(id);
      setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 2000);
    } catch {
      // Ignore clipboard errors in non-HTTPS contexts
    }
  }

  if (payouts.length === 0) {
    return (
      <Card className="p-10 text-center text-sm text-muted-foreground">
        Không có yêu cầu rút tiền nào.
      </Card>
    );
  }

  return (
    <Card className="divide-y divide-border overflow-hidden">
      {payouts.map((p) => {
        const canDisburse = p.status === "PENDING" || p.status === "APPROVED";
        const isQrOpen = openQrId === p.id;
        return (
          <div key={p.id} className="space-y-3 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-foreground">
                  {formatVnd(p.amount)} — {p.user.name}
                </p>
                <p className="text-xs text-muted-foreground">{p.user.email}</p>
                <p className="text-xs text-muted-foreground">
                  {p.bankName} · {p.bankAccountNumber} · {p.bankAccountName}
                </p>
                {p.providerRef && (
                  <p className="text-xs text-muted-foreground">
                    Mã đối soát:{" "}
                    <button
                      type="button"
                      onClick={() => copyMemo(p.id, p.providerRef!)}
                      className="rounded bg-muted px-1.5 py-0.5 font-mono text-foreground hover:opacity-80"
                    >
                      {p.providerRef} {copiedId === p.id ? "✓" : "📋"}
                    </button>
                  </p>
                )}
                {p.note && <p className="text-xs text-emerald-700 dark:text-emerald-400">{p.note}</p>}
                <p className="text-xs text-muted-foreground">{formatDate(p.createdAt)}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={payoutStatusTone(p.status)}>{payoutStatusLabel(p.status)}</Badge>
                {canDisburse && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setOpenQrId(isQrOpen ? null : p.id)}
                  >
                    {isQrOpen ? "Ẩn VietQR" : "Quét VietQR chi tiền"}
                  </Button>
                )}
                {p.status === "PENDING" && (
                  <>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={updatingId === p.id}
                      onClick={() => updateStatus(p.id, "APPROVED")}
                    >
                      Duyệt
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={updatingId === p.id}
                      onClick={() => updateStatus(p.id, "REJECTED")}
                    >
                      Từ chối
                    </Button>
                  </>
                )}
                {canDisburse && (
                  <Button
                    size="sm"
                    disabled={updatingId === p.id}
                    onClick={() => updateStatus(p.id, "PAID")}
                  >
                    Đánh dấu đã CK
                  </Button>
                )}
              </div>
            </div>

            {isQrOpen && canDisburse && (
              <div className="flex flex-col items-start gap-4 rounded-lg border border-border bg-muted/40 p-4 sm:flex-row sm:items-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/admin/payouts/${p.id}/qr`}
                  alt={`VietQR chuyển ${formatVnd(p.amount)} tới ${p.bankAccountNumber}`}
                  width={200}
                  height={200}
                  className="rounded-lg border border-border bg-white p-1"
                />
                <div className="space-y-1.5 text-xs text-muted-foreground">
                  <p className="text-sm font-semibold text-foreground">
                    Quét bằng ứng dụng ngân hàng để chuyển khoản tự đối soát
                  </p>
                  <p>
                    Người nhận: <strong className="text-foreground">{p.bankAccountName}</strong> ({p.bankName} · {p.bankAccountNumber})
                  </p>
                  <p>
                    Số tiền: <strong className="text-foreground">{formatVnd(p.amount)}</strong>
                  </p>
                  {p.providerRef && (
                    <p>
                      Nội dung CK (giữ nguyên):{" "}
                      <code className="rounded bg-surface px-1.5 py-0.5 font-mono font-semibold text-foreground">
                        {p.providerRef}
                      </code>
                    </p>
                  )}
                  <p className="pt-1">
                    Sau khi chuyển khoản đúng nội dung trên, hệ thống đối soát sẽ tự động cập nhật trạng thái sang{" "}
                    <strong className="text-foreground">Đã chuyển khoản</strong>.
                  </p>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </Card>
  );
}
