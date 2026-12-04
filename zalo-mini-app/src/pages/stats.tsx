import { useCallback, useEffect, useState } from "react";
import { Box, Button, Page, Spinner, Text } from "zmp-ui";
import { api, formatVnd, type StatsPeriod, type StatsResponse } from "../lib/api";

const TABS: { key: StatsPeriod; label: string }[] = [
  { key: "day", label: "Ngày" },
  { key: "week", label: "Tuần" },
  { key: "month", label: "Tháng" },
  { key: "year", label: "Năm" },
  { key: "all", label: "Tất cả" },
];

const META: Record<StatsPeriod, { label: string; unit: string; vs: string }> = {
  day: { label: "hôm nay", unit: "giờ", vs: "so với cùng kỳ hôm qua" },
  week: { label: "tuần này", unit: "ngày", vs: "so với cùng kỳ tuần trước" },
  month: { label: "tháng này", unit: "tuần", vs: "so với cùng kỳ tháng trước" },
  year: { label: "năm nay", unit: "tháng", vs: "so với cùng kỳ năm trước" },
  all: { label: "từ khi tham gia", unit: "năm", vs: "" },
};

export default function StatsPage() {
  const [period, setPeriod] = useState<StatsPeriod>("month");
  const [data, setData] = useState<StatsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback((p: StatsPeriod) => {
    setError(null);
    setData(null);
    api
      .stats(p)
      .then(setData)
      .catch((err: Error) => setError(err.message));
  }, []);

  useEffect(() => {
    load(period);
  }, [load, period]);

  const meta = META[period];
  const maxBar = data ? Math.max(1, ...data.buckets.map((b) => b.confirmed + b.pending)) : 1;
  const maxShop = data ? Math.max(1, ...data.byShop.map((s) => s.amount)) : 1;

  return (
    <Page className="kb-page">
      <div className="kb-tabs" role="tablist" aria-label="Khoảng thời gian">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            className="kb-tab"
            aria-selected={period === t.key}
            onClick={() => setPeriod(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <Box className="kb-card">
          <Text>{error}</Text>
          <Button className="kb-mt8" onClick={() => load(period)}>
            Thử lại
          </Button>
        </Box>
      )}

      {!error && !data && (
        <Box className="kb-center kb-pad">
          <Spinner />
        </Box>
      )}

      {data && (
        <>
          <div className="kb-total">
            <Text size="small" bold>
              Tổng hoàn {meta.label}
            </Text>
            <div className="kb-total-amount">{formatVnd(data.total)}</div>
            <Text size="small">
              {data.orderCount} đơn
              {data.changePct !== null && ` · ${data.changePct > 0 ? "+" : ""}${Math.round(data.changePct)}% ${meta.vs}`}
            </Text>
          </div>

          <div className="kb-kpis">
            <div className="kb-kpi">
              <div className="kb-kpi-label">
                <span className="kb-dot" style={{ background: "var(--kb-money)" }} />
                Đã duyệt
              </div>
              <div className="kb-kpi-value" style={{ color: "var(--kb-money)" }}>
                {formatVnd(data.confirmed)}
              </div>
            </div>
            <div className="kb-kpi">
              <div className="kb-kpi-label">
                <span className="kb-dot" style={{ background: "var(--kb-brand)" }} />
                Chờ duyệt
              </div>
              <div className="kb-kpi-value">{formatVnd(data.pending)}</div>
            </div>
            <div className="kb-kpi">
              <div className="kb-kpi-label">
                <span className="kb-dot" style={{ background: "var(--kb-danger)" }} />
                Bị huỷ
              </div>
              <div className="kb-kpi-value" style={{ color: "var(--kb-danger)" }}>
                {formatVnd(data.cancelled)}
              </div>
            </div>
          </div>

          <div className="kb-card">
            <Text.Title size="small">Theo {meta.unit}</Text.Title>
            <div className="kb-bars kb-mt8">
              {data.buckets.map((b) => (
                <div key={b.label} className="kb-bar-col">
                  <div className="kb-bar-pending" style={{ height: `${(b.pending / maxBar) * 140}px` }} />
                  <div className="kb-bar-ok" style={{ height: `${(b.confirmed / maxBar) * 140}px` }} />
                </div>
              ))}
            </div>
            <div className="kb-bar-labels">
              {data.buckets.map((b) => (
                <span key={b.label}>{b.label}</span>
              ))}
            </div>
          </div>

          <div className="kb-card">
            <Text.Title size="small">Theo cửa hàng</Text.Title>
            {data.byShop.length === 0 && (
              <Text size="small" className="kb-muted kb-mt8">
                Chưa có đơn trong kỳ này.
              </Text>
            )}
            {data.byShop.map((s) => (
              <div key={s.shopId} className="kb-shop-row kb-mt8">
                <Box flex justifyContent="space-between">
                  <Text size="small" bold>
                    {s.name}
                  </Text>
                  <Text size="small" bold>
                    {formatVnd(s.amount)}
                  </Text>
                </Box>
                <div className="kb-shop-track">
                  <div className="kb-shop-fill" style={{ width: `${(s.amount / maxShop) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>

          <Text size="xSmall" className="kb-muted">
            Chỉ tiền Đã duyệt mới rút được. Tiền Chờ duyệt có thể bị huỷ nếu sàn không xác nhận đơn.
          </Text>
        </>
      )}
    </Page>
  );
}
