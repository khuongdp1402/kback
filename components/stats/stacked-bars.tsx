import { formatVnd } from "@/lib/format";

type Bucket = { label: string; confirmed: number; pending: number };

const CHART_H = 200;

export function StackedBars({ buckets }: { buckets: Bucket[] }) {
  const max = Math.max(1, ...buckets.map((b) => b.confirmed + b.pending));
  return (
    <div className="overflow-x-auto">
      <div
        className="flex min-w-[520px] items-end gap-2.5 border-b border-border pt-2"
        style={{ height: CHART_H + 8 }}
      >
        {buckets.map((b) => {
          const total = b.confirmed + b.pending;
          return (
            <div
              key={b.label}
              className="flex h-full flex-1 flex-col items-center justify-end"
              title={`${b.label}: ${formatVnd(total)}`}
            >
              <div className="flex w-full max-w-11 flex-col justify-end">
                <div
                  className="rounded-t-lg bg-brand-gradient"
                  style={{ height: `${(b.pending / max) * CHART_H}px` }}
                />
                <div
                  className="bg-foreground"
                  style={{ height: `${(b.confirmed / max) * CHART_H}px` }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex min-w-[520px] gap-2.5 pt-2">
        {buckets.map((b) => (
          <span key={b.label} className="flex-1 text-center text-xs text-muted-foreground">
            {b.label}
          </span>
        ))}
      </div>
    </div>
  );
}
