import Link from "next/link";
import type { StatsPeriod } from "@/lib/stats/commission-stats";

const TABS: { value: StatsPeriod; label: string }[] = [
  { value: "day", label: "Ngày" },
  { value: "week", label: "Tuần" },
  { value: "month", label: "Tháng" },
  { value: "year", label: "Năm" },
  { value: "all", label: "Tất cả" },
];

export function PeriodTabs({ current }: { current: StatsPeriod }) {
  return (
    <nav
      aria-label="Khoảng thời gian"
      className="flex flex-wrap gap-1 rounded-2xl border border-border bg-surface-muted p-1"
    >
      {TABS.map((t) => {
        const selected = t.value === current;
        return (
          <Link
            key={t.value}
            href={`?period=${t.value}`}
            aria-current={selected ? "page" : undefined}
            className={`inline-flex h-10 items-center rounded-xl px-4 text-sm font-bold ${
              selected ? "bg-brand text-on-brand" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
