"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

const banks = [
  "Timo Bank",
  "Vietcombank",
  "Techcombank",
  "BIDV",
  "VietinBank",
  "MB Bank",
  "ACB",
  "VPBank",
  "Sacombank",
  "TPBank",
  "Agribank",
  "Momo (ví điện tử)",
];

interface DefaultBank {
  bankName?: string | null;
  bankAccountNumber?: string | null;
  bankAccountName?: string | null;
}

export function PayoutForm({
  availableBalance,
  defaultBank,
}: {
  availableBalance: number;
  defaultBank?: DefaultBank;
}) {
  const router = useRouter();
  const bankOptions =
    defaultBank?.bankName && !banks.includes(defaultBank.bankName)
      ? [defaultBank.bankName, ...banks]
      : banks;
  const initialBank =
    defaultBank?.bankName && bankOptions.includes(defaultBank.bankName)
      ? defaultBank.bankName
      : bankOptions[0];
  const [amount, setAmount] = useState("");
  const [bankName, setBankName] = useState(initialBank);
  const [bankAccountNumber, setBankAccountNumber] = useState(
    defaultBank?.bankAccountNumber ?? "",
  );
  const [bankAccountName, setBankAccountName] = useState(
    defaultBank?.bankAccountName ?? "",
  );
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [savingBank, setSavingBank] = useState(false);

  async function handleSaveBank() {
    setError(null);
    setSuccess(null);
    setSavingBank(true);
    const res = await fetch("/api/account/bank", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bankName,
        bankAccountNumber,
        bankAccountName,
      }),
    });
    setSavingBank(false);

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Không thể lưu thông tin ngân hàng");
      return;
    }

    setSuccess("Đã lưu thông tin ngân hàng mặc định.");
    router.refresh();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount < 10000) {
      setError("Số tiền rút tối thiểu là 10.000₫");
      return;
    }
    if (numericAmount > availableBalance) {
      setError("Số tiền vượt quá số dư khả dụng");
      return;
    }

    setLoading(true);
    const res = await fetch("/api/payouts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: numericAmount,
        bankName,
        bankAccountNumber,
        bankAccountName,
      }),
    });
    setLoading(false);

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Không thể tạo yêu cầu rút tiền");
      return;
    }

    setSuccess("Yêu cầu rút tiền đã được tạo và đang xử lý.");
    setAmount("");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="amount" className="mb-1.5 block text-sm font-medium text-foreground">
          Số tiền muốn rút (VND)
        </label>
        <input
          id="amount"
          type="number"
          min={10000}
          max={availableBalance}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="w-full rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          placeholder="Ví dụ: 100000"
          required
        />
      </div>
      <div>
        <label htmlFor="bankName" className="mb-1.5 block text-sm font-medium text-foreground">
          Ngân hàng / ví điện tử
        </label>
        <select
          id="bankName"
          value={bankName}
          onChange={(e) => setBankName(e.target.value)}
          className="w-full rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        >
          {bankOptions.map((bank) => (
            <option key={bank} value={bank}>
              {bank}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="accNumber" className="mb-1.5 block text-sm font-medium text-foreground">
          Số tài khoản
        </label>
        <input
          id="accNumber"
          type="text"
          required
          value={bankAccountNumber}
          onChange={(e) => setBankAccountNumber(e.target.value)}
          className="w-full rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
      </div>
      <div>
        <label htmlFor="accName" className="mb-1.5 block text-sm font-medium text-foreground">
          Tên chủ tài khoản
        </label>
        <input
          id="accName"
          type="text"
          required
          value={bankAccountName}
          onChange={(e) => setBankAccountName(e.target.value.toUpperCase())}
          className="w-full rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          placeholder="NGUYEN VAN A"
        />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {success && <p className="text-sm text-brand-dark">{success}</p>}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button type="submit" className="flex-1" disabled={loading || savingBank}>
          {loading ? "Đang gửi yêu cầu..." : "Yêu cầu rút tiền"}
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={loading || savingBank}
          onClick={handleSaveBank}
        >
          {savingBank ? "Đang lưu..." : "Lưu TK ngân hàng"}
        </Button>
      </div>
    </form>
  );
}
