# KBack Redesign — vàng mơ ombre, thống kê hoa hồng, Zalo & mobile

Ngày: 2026-12-02 · Thiết kế đã duyệt: https://claude.ai/code/artifact/cac08ec4-3832-4222-b6a4-d307da9f9043

## 1. Mục tiêu

- Đổi bộ nhận diện từ hồng sang **vàng mơ ombre**, giao diện **sáng mặc định**, có **chế độ tối** bật bằng nút.
- Linh vật **Heo Bỏ Ống** (vàng) thay "Bé Heo"; icon vẽ lại đồng bộ.
- Web: gọn trang chủ, chatbot dạng nút nổi có icon chat + badge.
- **Thống kê hoàn tiền** theo Ngày / Tuần / Tháng / Năm / Tất cả cho web, Zalo Mini App, app mobile.
- Zalo Mini App và app mobile cùng giao diện.
- Rà soát nội dung để không vi phạm chính sách sàn / mạng affiliate.

Ngoài phạm vi đợt này: push notification, Share Extension native (cần dev build + tài khoản Apple), liên kết tài khoản web ↔ Zalo.

## 2. Design tokens (dùng chung web / Zalo / mobile)

| Token | Sáng | Tối |
|---|---|---|
| bg | #FFFAF3 | #14120C |
| surface | #FFFFFF | #1E1B13 |
| surface-muted | #FDF1E0 | #29251A |
| border | #EEE2CF | #3A3424 |
| foreground | #1C1A14 | #F7F1E1 |
| muted-foreground | #615945 | #BDB39A |
| brand | #FCC988 | #FCC988 |
| brand-strong (nhấn, đồng xu) | #E9AE6A | #E9AE6A |
| brand-soft | #FFF1DC | #3A2C1A |
| brand-text (chữ link/nhấn) | #87561C | #FCC988 |
| money (đã duyệt) | #0B7A4F | #3DD69E |
| danger (bị huỷ) | #B42318 | #FF8A80 |
| brand-gradient | `linear-gradient(135deg,#F8C98A 0%,#D3C396 100%)` | như sáng |

Chữ trên nền brand/gradient luôn là #1C1A14. Font: **Be Vietnam Pro** (400–800, subset vietnamese) thay Geist + Fraunces (Fraunces không có dấu tiếng Việt).

## 3. Web (Next.js)

**Theme**
- `app/globals.css`: tokens mục 2; bỏ nhánh `prefers-color-scheme` — sáng là mặc định, tối chỉ khi `<html data-theme="dark">`.
- `components/theme-toggle.tsx` (client): đổi `data-theme`, lưu `localStorage["kback-theme"]`. Script inline nhỏ trong `app/layout.tsx` đặt theme trước khi render để không nháy.
- Nút toggle ở `site-header.tsx` và sidebar/top bar dashboard.

**Linh vật & icon**
- `components/mascot.tsx`, `public/icons/mascot.svg`: Heo Bỏ Ống vàng theo artboard "Bộ nhận diện". PNG icon (192/256/384/512/maskable) sinh lại từ SVG bằng script dev `scripts/render-icons.ts` (resvg qua npx, không thêm dependency runtime).
- `components/icons.tsx`: bộ 12+ icon nét 2px dùng chung (home, deals, wallet, stats, chat, bell, user, link, clock, shield, bank, share, sun, moon); `dashboard-nav.tsx` dùng bộ này.

**Trang chủ `app/(marketing)/page.tsx`**
- Bỏ section "Chỉ 3 bước…" và nút "Xem cách hoạt động".
- FAQ: còn 4 câu (tỷ lệ thực nhận, thời gian tiền về, vì sao bị huỷ, có mất phí không), bố cục 2 cột "Hỏi nhanh" + accordion `<details>`.
- Card shop: ô chữ cái đầu thay emoji/logo, hiện "Hoàn X%" (mức hạng Thành viên, số thật từ DB).
- Hero theo artboard Web-Home; giữ `PasteLinkForm`.

**Chatbot `components/chat-widget.tsx`**
- Nút tròn 60px nền gradient, icon bong bóng chat (không chữ "Hỏi Bé Heo").
- Chấm đỏ khi chưa mở lần nào (`localStorage["kback-chat-seen"]`).
- Bong bóng "Chat ngay với Heo Bỏ Ống" hiện 1 lần mỗi phiên (`sessionStorage`), tự ẩn sau 6 giây, có nút đóng.
- Đổi mọi chuỗi "Bé Heo" → "Heo Bỏ Ống" (web, `lib/chatbot/*`, API chat, Zalo).

**Thống kê `/stats`**
- Trang mới `app/(dashboard)/stats/page.tsx` (server component, `?period=day|week|month|year|all`, mặc định `month`), thêm vào nav ("Thống kê").
- Bố cục theo artboard Web-Stats: tab khoảng thời gian (link), thẻ tổng (gradient) + Đã duyệt / Chờ duyệt / Bị huỷ, biểu đồ cột chồng (CSS, không thêm thư viện chart), theo cửa hàng, đơn gần đây, dòng lưu ý "Chỉ tiền Đã duyệt mới rút được…".

## 4. Logic thống kê — `lib/stats/commission-stats.ts`

- Số liệu = `Transaction.cashbackAmount` (tiền **khách thực nhận**), lọc theo `userId`, mốc thời gian `createdAt`. Không bao giờ lộ `baseCashbackAmount`.
- Nhóm trạng thái: `confirmed` = CONFIRMED; `pending` = PENDING; `cancelled` = REJECTED + EXPIRED. Tổng hiển thị = confirmed + pending (đơn huỷ không cộng vào tổng).
- Múi giờ cố định Asia/Ho_Chi_Minh (UTC+7, không DST).
- Khoảng & cột:
  - `day`: hôm nay, 6 cột × 4 giờ
  - `week`: tuần hiện tại T2→CN, 7 cột
  - `month`: tháng hiện tại, cột theo tuần (ngày 1–7, 8–14, 15–21, 22–28, 29–hết)
  - `year`: năm hiện tại, 12 cột tháng
  - `all`: từ giao dịch đầu tiên, cột theo năm
- So sánh với kỳ trước (day/week/month/year): % thay đổi của tổng; `all` không có.
- API: `getCommissionStats(userId, period, now = new Date())` (query Prisma) + hàm thuần `summarize(transactions, period, now)` để test.
- Kết quả: `{ period, range:{from,to}, total, confirmed, pending, cancelled, orderCount, changePct|null, buckets:[{label, confirmed, pending}], byShop:[{shopId, name, amount}], recent:[…5 đơn] }`.
- Test: `lib/stats/commission-stats.test.ts` chạy bằng `node --import tsx --test` (đã có `tsx`, không thêm thư viện), script `npm test`. Bao phủ: ranh giới ngày theo UTC+7, tuần bắt đầu T2, tháng 29–31 ngày, nhóm trạng thái, changePct khi kỳ trước = 0.

## 5. Zalo Mini App

- `app-config.json`: `headerColor` "#FCC988", `textColor` "black".
- `src/css/app.css`: tokens mục 2 (sáng; tối khi `data-theme="dark"`, mặc định theo cài đặt Zalo qua `zmp-sdk getSystemInfo().zaloTheme` nếu có, kèm nút đổi).
- Thanh tab 4 mục: Trang chủ · Ưu đãi · Thống kê · Ví. Chat chuyển thành nút nổi (trang chat giữ nguyên route).
- `pages/home.tsx`: thẻ số dư tối (rút được + đang chờ), thẻ dán link + kết quả ước tính, lưới cửa hàng — theo artboard Zalo-Home.
- `pages/stats.tsx` mới + `GET /api/zalo/stats?period=` (dùng chung `getCommissionStats`, auth bearer như các route `/api/zalo/*`).
- `components/mascot.tsx`, icon: dùng bộ mới.
- Thêm link Điều khoản / Chính sách bảo mật ở trang Ví (Zalo yêu cầu khi duyệt).

## 6. App mobile (Expo, Android + iOS)

Hướng **lai**: khung điều hướng native, nội dung là web đã đổi giao diện.

- `expo-router` hoặc React Navigation bottom tabs (chọn React Navigation — ít đổi cấu trúc): 5 tab Trang chủ · Ưu đãi · **Chat** (nút giữa nổi) · Thống kê · Ví, icon từ bộ mới (`react-native-svg`).
- Mỗi tab là một WebView tới route tương ứng (`/dashboard`, `/deals`, `/stats`, `/wallet`, chat = `/dashboard?chat=1`), thêm `?app=1` để web ẩn sidebar/bottom nav/nút chat nổi của chính nó (cookie đăng nhập dùng chung giữa các WebView).
- Native: banner phát hiện link sàn trong clipboard khi app trở lại foreground (`expo-clipboard`), bấm → mở tab Trang chủ với link đã dán; theme sáng/tối theo hệ thống, gửi xuống web qua `data-theme`.
- Icon app + splash từ Heo Bỏ Ống mới.
- Kiểm chứng: `tsc --noEmit`, `expo-doctor`, `expo export` cả android + ios.

## 7. Tuân thủ chính sách chiến dịch

Áp dụng cho mọi nền tảng:
- Không dùng logo / nhận diện thương hiệu sàn (chỉ tên chữ + ô chữ cái).
- Không "lên tới", "tối đa", "cao nhất" cho tỷ lệ; chỉ hiển thị mức thực nhận theo hạng.
- Thời gian đối soát **theo từng shop**: thêm cột `Shop.settlementDaysMin`/`settlementDaysMax` (Int?, migration mới; seed Shopee qua AccessTrade = 75–105). Giao diện hiện đúng khoảng của shop ("Đối soát 75–105 ngày"); chỗ chung (hero, FAQ) ghi "tuỳ sàn, thường 1–3 tháng". Luôn nói rõ tiền "chờ duyệt" có thể bị huỷ.
- Không hiển thị hoa hồng gốc của mạng affiliate (vd "Hoa hồng 24%") cho khách.
- Footer + Zalo: "KBack nhận hoa hồng tiếp thị liên kết… không phải đối tác chính thức của Shopee, Lazada, Tiki, TikTok Shop; tên thương hiệu thuộc chủ sở hữu."
- Không thưởng giới thiệu, không khuyến khích tự mua hộ / gom đơn, không nút "mua lại để nhận thêm".
- Không mở trang thanh toán sàn trong WebView (giữ quy tắc `IN_APP_HOSTS` hiện có).
- Thông tin pháp nhân: đọc từ `lib/legal.ts`; chỉ hiển thị khi đã điền (chủ dự án cung cấp tên, MST, địa chỉ).

## 8. Thứ tự triển khai & kiểm tra

1. Tokens + font + theme toggle + mascot/icon (web) → chạy `npm run lint`, `next build`.
2. Trang chủ + chat widget + footer tuân thủ.
3. `lib/stats` (TDD) → trang `/stats` + nav.
4. Zalo: tokens, tab, home, stats + API → `npm run typecheck`, `vite build`.
5. Mobile lai → tsc, expo-doctor, expo export.
6. Rà soát nội dung tuân thủ (grep "Bé Heo", "lên tới", emoji logo sàn) và chạy lại toàn bộ kiểm tra.

## Còn lại (sau triển khai)

**Cần người kiểm tra bằng mắt** (chưa có trình duyệt trong quá trình triển khai): từng màn so với artboard ở sáng/tối, 390px và 1280px (web landing, stats, dashboard; Zalo home/stats; mobile home/stats).

**Chưa làm / chờ bên ngoài**
- DB local chưa áp dụng migration (`prisma migrate status` báo chưa apply, gồm `shop_settlement_days`); cần `migrate deploy` + seed rồi kiểm tra thực tế trang có dữ liệu.
- Push notification và iOS Share Extension: hoãn.
- Thông tin pháp nhân: điền các biến `LEGAL_*` (tên, MST, địa chỉ) để footer/Zalo hiển thị.

**Minor đã hoãn (mỗi dòng một task)**
- Task 1: `--font-sans` tự tham chiếu trong @theme (đổi tên biến next/font); theme toggle chưa đồng bộ giữa các tab.
- Task 2: Mascot vuông bị letterbox ~17%; drop-shadow hồng ở landing cũ; logo.tsx trùng glyph heo, regex strip `<svg>` ở render-icons.
- Task 3: test tuần dùng map-override hack, thiếu test 23:30→"20h", tháng Jan→Dec và Feb nhuận.
- Task 4: cột chart không bo đỉnh khi pending=0; thiếu role=img/aria; dashboard chạy full getCommissionStats cho một số; legend pending gradient vs chấm phẳng.
- Task 5: teaser key đặt trước khi hiện (StrictMode dev); "Xem ưu đãi →" khác artboard; FAQ đầu chưa mở sẵn; format select ở lib/deals.ts; rateUpTo còn trong API công khai.
- Task 6: home lặp chữ đối soát của EstimateCard; stats thiếu guard response cũ; link pháp lý chỉ hiện sau khi load me; lưới shop từ deals trang 1; FAB có thể che hàng cuối; API_BASE trùng ở open-link.ts.
- Task 7: mở cùng link hai lần không reload, pull-to-refresh gửi lại ?paste; icon deals đã chọn mất chấm; bottomOffset cứng 72; splash key ở top-level.
- Task 8: emoji sàn đã thay bằng ô chữ cái ở UI khách; cột "Hoa hồng gốc" đã bỏ khỏi /transactions; các trường `shopEmoji`/`logoEmoji` trong API giữ tên cũ nhưng nay chứa chữ cái (nên đổi tên thành `shopInitial`).
