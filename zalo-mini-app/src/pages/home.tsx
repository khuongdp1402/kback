import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Box, Button, Input, Page, Text, useSnackbar } from "zmp-ui";
import { api, ApiError, formatVnd, type CashbackEstimate, type MeResponse } from "../lib/api";
import { copyText, openInBrowser, openTrackedLink, readClipboardUrl } from "../lib/open-link";
import { EstimateCard } from "../components/estimate-card";

export default function HomePage() {
  const { openSnackbar } = useSnackbar();
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [shops, setShops] = useState<{ name: string; rate: number }[]>([]);
  const [result, setResult] = useState<{ trackedUrl: string; estimate: CashbackEstimate } | null>(null);

  useEffect(() => {
    api.me().then(setMe).catch(() => undefined);
    api
      .deals()
      .then((d) => {
        const seen = new Map<string, number>();
        for (const it of d.items) if (!seen.has(it.shopName)) seen.set(it.shopName, it.rateFrom);
        setShops([...seen].slice(0, 8).map(([name, rate]) => ({ name, rate })));
      })
      .catch(() => undefined);
  }, []);

  async function handleCreate(targetUrl = url) {
    if (!targetUrl.trim()) {
      setError("Vui lòng dán link sản phẩm");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await api.createLink(targetUrl.trim());
      setResult({ trackedUrl: data.trackedUrl, estimate: data.estimate });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Có lỗi xảy ra, vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }

  async function handlePasteFromClipboard() {
    const found = await readClipboardUrl();
    if (!found) {
      openSnackbar({ text: "Không đọc được link trong bộ nhớ tạm — hãy dán thủ công", type: "warning" });
      return;
    }
    setUrl(found);
    void handleCreate(found);
  }

  async function handleCopy() {
    if (!result) return;
    const ok = await copyText(result.trackedUrl);
    openSnackbar({ text: ok ? "Đã sao chép link hoàn tiền" : "Không sao chép được", type: ok ? "success" : "error" });
  }

  return (
    <Page className="kb-page">
      {me && (
        <div className="kb-balance">
          <Box flex justifyContent="space-between" alignItems="center">
            <span className="kb-balance-sub">Chào {me.user.name}</span>
            <span className="kb-pill">Hạng {me.membership.label}</span>
          </Box>
          <Box flex justifyContent="space-between" alignItems="flex-end" className="kb-mt8">
            <div>
              <div className="kb-balance-sub">Số dư rút được</div>
              <div className="kb-balance-amount">{formatVnd(me.wallet.availableBalance)}</div>
              <div className="kb-balance-pending">+{formatVnd(me.wallet.pendingBalance)} đang chờ duyệt</div>
            </div>
            <button type="button" className="kb-btn-small" onClick={() => navigate("/wallet")}>
              Xem ví
            </button>
          </Box>
        </div>
      )}

      <Box className="kb-card">
        <Text.Title size="small" className="kb-mt8">
          Dán link để nhận hoàn tiền
        </Text.Title>
        <Input
          label="Link sản phẩm"
          placeholder="https://shopee.vn/..."
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          clearable
          status={error ? "error" : undefined}
          errorText={error ?? undefined}
        />
        <Box className="kb-actions">
          <Button fullWidth loading={loading} onClick={() => void handleCreate()}>
            Tạo link hoàn tiền
          </Button>
          <Button fullWidth variant="secondary" onClick={() => void handlePasteFromClipboard()}>
            Dán từ bộ nhớ tạm
          </Button>
        </Box>
      </Box>

      {result && (
        <>
          <EstimateCard estimate={result.estimate} />
          <Box className="kb-card">
            <Button fullWidth onClick={() => void openTrackedLink(result.trackedUrl)}>
              Mua qua KBack
            </Button>
            <Box className="kb-actions">
              <Button fullWidth variant="secondary" onClick={() => void openInBrowser(result.trackedUrl)}>
                Mở bằng ứng dụng sàn
              </Button>
              <Button fullWidth variant="tertiary" onClick={() => void handleCopy()}>
                Sao chép link
              </Button>
            </Box>
            <Text size="xSmall" className="kb-muted kb-mt8">
              Ước tính theo hạng của bạn; số cuối cùng do sàn xác nhận sau. {result.estimate.settlement}.
            </Text>
            <Text size="xSmall" className="kb-muted kb-mt8">
              Lưu ý: hoàn tiền chỉ được ghi nhận khi bạn thanh toán ngay sau khi mở link này, không
              mở link sản phẩm khác xen giữa.
            </Text>
          </Box>
        </>
      )}

      {shops.length > 0 && (
        <>
          <Box flex justifyContent="space-between" alignItems="center" className="kb-section-title">
            <span>Cửa hàng</span>
            <button type="button" className="kb-link" onClick={() => navigate("/deals")}>
              Tất cả
            </button>
          </Box>
          <div className="kb-shop-grid">
            {shops.map((s) => (
              <button key={s.name} type="button" className="kb-shop-tile" onClick={() => navigate("/deals")}>
                <span className="kb-letter kb-letter-sm">{s.name.charAt(0).toUpperCase()}</span>
                <span>{s.name}</span>
                <span className="kb-money" style={{ fontSize: 11 }}>
                  Hoàn {s.rate}%
                </span>
              </button>
            ))}
          </div>
        </>
      )}
    </Page>
  );
}
