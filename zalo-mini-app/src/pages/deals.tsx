import { useCallback, useEffect, useState } from "react";
import { Box, Button, Page, Spinner, Text, useSnackbar } from "zmp-ui";
import { api, ApiError, type DealItem } from "../lib/api";
import { openTrackedLink, shareDealToZalo } from "../lib/open-link";
import { Mascot } from "../components/mascot";

export default function DealsPage() {
  const { openSnackbar } = useSnackbar();
  const [items, setItems] = useState<DealItem[]>([]);
  const [cursor, setCursor] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [buyingId, setBuyingId] = useState<string | null>(null);

  const load = useCallback(async (next?: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.deals(next);
      setItems((prev) => (next ? [...prev, ...data.items] : data.items));
      setCursor(data.nextCursor);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không tải được deal.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function buy(deal: DealItem) {
    setBuyingId(deal.id);
    try {
      const { trackedUrl } = await api.dealLink(deal.id);
      await openTrackedLink(trackedUrl);
    } catch (err) {
      openSnackbar({ text: err instanceof ApiError ? err.message : "Không tạo được link", type: "error" });
    } finally {
      setBuyingId(null);
    }
  }

  async function share(deal: DealItem) {
    const result = await shareDealToZalo(deal);
    if (result === "copied") openSnackbar({ text: "Đã sao chép link deal", type: "success" });
    if (result === "failed") openSnackbar({ text: "Không chia sẻ được", type: "error" });
  }

  return (
    <Page className="kb-page">
      <Box className="kb-hero kb-hero-row">
        <span className="kb-mascot-badge">
          <Mascot size={52} title="" />
        </span>
        <Box>
          <Text.Title size="large" className="kb-hero-title">
            Deal hot hôm nay
          </Text.Title>
          <Text size="small" className="kb-hero-sub">
            Bấm “Mua” để nhận link hoàn tiền của riêng bạn.
          </Text>
        </Box>
      </Box>

      {error && (
        <Box className="kb-card">
          <Text>{error}</Text>
          <Button className="kb-mt8" onClick={() => void load()}>
            Thử lại
          </Button>
        </Box>
      )}

      {!error && !loading && items.length === 0 && (
        <Box className="kb-card kb-center">
          <Mascot size={72} withCoin={false} title="" />
          <Text size="small" className="kb-muted kb-mt8">
            Chưa có deal nào — quay lại sau nhé!
          </Text>
        </Box>
      )}

      <div className="kb-deal-grid">
        {items.map((deal) => (
          <div key={deal.id} className="kb-deal">
            <div className="kb-deal-img">
              <img src={deal.imageUrl} alt={deal.name} loading="lazy" />
              <span className="kb-deal-shop">
                {deal.shopEmoji} {deal.shopName}
              </span>
            </div>
            <div className="kb-deal-body">
              {deal.note && <div className="kb-deal-note">{deal.note}</div>}
              <div className="kb-deal-name">{deal.name}</div>
              <div className="kb-accent kb-deal-rate">Hoàn {deal.rateFrom}%</div>
              <div className="kb-deal-actions">
                <Button size="small" fullWidth loading={buyingId === deal.id} onClick={() => void buy(deal)}>
                  Mua
                </Button>
                <Button size="small" variant="secondary" onClick={() => void share(deal)}>
                  Chia sẻ
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {loading && (
        <Box className="kb-center kb-pad">
          <Spinner />
        </Box>
      )}
      {!loading && cursor && (
        <Button fullWidth variant="tertiary" className="kb-mt8" onClick={() => void load(cursor)}>
          Xem thêm
        </Button>
      )}
    </Page>
  );
}
