# KBack Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Đổi KBack sang bộ nhận diện vàng mơ ombre (sáng mặc định + tối), Heo Bỏ Ống, thống kê hoàn tiền theo kỳ, đồng bộ web / Zalo Mini App / app Expo lai, tuân thủ chính sách chiến dịch.

**Architecture:** Design tokens CSS dùng chung (web `app/globals.css`, Zalo `src/css/app.css`). Logic thống kê thuần trong `lib/stats/` (có test), dùng bởi trang `/stats` (server component) và `GET /api/zalo/stats`. App mobile: tab bar native (React Navigation) + mỗi tab là WebView tới route web có `?app=1`.

**Tech Stack:** Next.js 16.3 (đọc `node_modules/next/dist/docs/` trước khi code — AGENTS.md), Prisma 7 + Postgres, Tailwind v4, zmp-ui/zmp-sdk + Vite, Expo SDK 54 / RN 0.81, `node --test` + `tsx`.

**Spec:** `docs/superpowers/specs/2026-12-02-kback-redesign-design.md` · Thiết kế: https://claude.ai/code/artifact/cac08ec4-3832-4222-b6a4-d307da9f9043

## Global Constraints

- Tokens đúng bảng mục 2 của spec (brand `#FCC988`, gradient `linear-gradient(135deg,#F8C98A 0%,#D3C396 100%)`, chữ trên brand luôn `#1C1A14`).
- Sáng là mặc định kể cả khi OS ở chế độ tối; tối chỉ khi `data-theme="dark"`.
- Font Be Vietnam Pro (400–800, subset `vietnamese`); bỏ Geist/Fraunces.
- Tên linh vật: "Heo Bỏ Ống". Không còn chuỗi "Bé Heo" ở bất kỳ đâu.
- Không "lên tới", "tối đa", "cao nhất" cho tỷ lệ hoàn; không logo/emoji thương hiệu sàn; không hiển thị `baseCashbackAmount`/hoa hồng gốc.
- Thời gian đối soát lấy từ `Shop.settlementDaysMin/Max`; chỗ chung ghi "tuỳ sàn, thường 1–3 tháng".
- Không thêm thư viện chart; không thêm test framework (dùng `node --test`).
- Commit chỉ trên nhánh `feat/redesign-vang-mo`, không push.

## Review Focus

- Giao dịch lúc 23:30 giờ VN (16:30 UTC) phải rơi vào **ngày VN đó**, không phải ngày UTC → test `summarize groups by VN day near midnight` (Task 3).
- Chủ nhật VN thuộc tuần T2→CN đang xét, không mở tuần mới → test `week starts Monday, Sunday belongs to same week` (Task 3).
- Người dùng chưa có giao dịch nào: `all` không crash, trả mảng cột rỗng / tổng 0; trang `/stats` hiện trạng thái trống có Heo Bỏ Ống → test `empty input returns zeros` (Task 3) + kiểm tay Task 4.
- `period` lạ trong query (`?period=abc`) → về `month`, API Zalo trả 200 với `month` → test `parsePeriod falls back to month` (Task 3).
- Theme: tải lại trang khi đã chọn tối không bị nháy sáng; localStorage bị chặn (Safari private) không làm vỡ trang → kiểm tay Task 1 (try/catch quanh mọi truy cập storage).

---

### Task 1: Tokens, font, theme toggle

**Files:**
- Modify: `app/globals.css`, `app/layout.tsx`, `components/site-header.tsx`, `app/(dashboard)/layout.tsx`
- Create: `components/theme-toggle.tsx`

**Interfaces:**
- Produces: CSS vars `--background --foreground --surface --surface-muted --border --muted-foreground --brand --brand-strong --brand-soft --brand-text --money --danger --brand-gradient`, Tailwind colors cùng tên (`bg-brand`, `text-money`, …), utility class `.bg-brand-gradient`. `<ThemeToggle className?: string />`. localStorage key `kback-theme` = `"light" | "dark"`.

- [ ] **Step 1:** Viết lại `:root` + `:root[data-theme="dark"]` theo spec mục 2; xoá khối `@media (prefers-color-scheme: dark)`; giữ alias cũ (`--accent`, `--garnet`) trỏ sang `--money`/`--brand-strong` để trang chưa sửa không vỡ; thêm `.bg-brand-gradient{background:var(--brand-gradient);color:#1C1A14}`.
- [ ] **Step 2:** `app/layout.tsx`: `Be_Vietnam_Pro({ subsets:["latin","vietnamese"], weight:["400","500","600","700","800"], variable:"--font-sans" })`; script inline trong `<head>` đọc `kback-theme` (try/catch) và đặt `document.documentElement.dataset.theme`; `<html suppressHydrationWarning>`. Đổi `.font-display` thành cùng font, weight 800.
- [ ] **Step 3:** `ThemeToggle` (client): nút 40×40, `aria-label="Chuyển chế độ sáng/tối"`, icon sun/moon (Task 2), đổi `data-theme` + lưu storage (try/catch). Gắn vào `site-header.tsx` và top bar + sidebar dashboard.
- [ ] **Step 4:** `npm run lint && npx next build` → không lỗi. Kiểm tay trên `npm run dev`: chọn tối, F5 không nháy; DevTools chặn storage → trang vẫn chạy.
- [ ] **Step 5:** Commit `feat(ui): vàng mơ tokens, Be Vietnam Pro, theme toggle`.

### Task 2: Heo Bỏ Ống + bộ icon

**Files:**
- Modify: `components/mascot.tsx`, `public/icons/mascot.svg`, `components/dashboard-nav.tsx`, `components/logo.tsx`
- Create: `components/icons.tsx`, `scripts/render-icons.ts`
- Regenerate: `public/icons/icon-{192,256,384,512}.png`, `icon-maskable-512.png`

**Interfaces:**
- Produces: `Mascot({ className?, withCoin?: boolean })` (SVG viewBox `0 0 120 100`, path/màu đúng artboard "Bộ nhận diện"), `Icon({ name: IconName, className? })`, `type IconName = "home"|"deals"|"wallet"|"stats"|"chat"|"bell"|"user"|"link"|"clock"|"shield"|"bank"|"share"|"sun"|"moon"`. Path data copy từ artboard (stroke 2, round).

- [ ] **Step 1:** Viết `icons.tsx`, `mascot.tsx`, `mascot.svg` (cùng hình). Logo = ô 36px gradient + heo đen giản lược + chữ "KBack" 800.
- [ ] **Step 2:** `dashboard-nav.tsx` dùng `Icon`; thêm mục `{ href:"/stats", label:"Thống kê", icon:"stats" }` giữa "Đơn hàng" và "Ví" (bottom nav mobile: Trang chủ · Sàn · Thống kê · Ví, "Đơn hàng" chỉ còn ở sidebar).
- [ ] **Step 3:** `scripts/render-icons.ts`: dùng `npx --yes @resvg/resvg-js-cli` render `mascot.svg` trên nền `#FCC988` ra các PNG (maskable: heo chiếm 60% giữa). Chạy 1 lần, kiểm ảnh bằng mắt. Copy `icon-512.png` sang `mobile/assets/icon.png`, `adaptive-icon.png`, `splash-icon.png`.
- [ ] **Step 4:** `npm run lint` sạch. Commit `feat(ui): Heo Bỏ Ống mascot and icon set`.

### Task 3: Logic thống kê (TDD)

**Files:**
- Create: `lib/stats/commission-stats.ts`, `lib/stats/commission-stats.test.ts`
- Modify: `package.json` (`"test": "node --import tsx --test \"lib/**/*.test.ts\""`)

**Interfaces:**
- Produces:
  ```ts
  export type StatsPeriod = "day"|"week"|"month"|"year"|"all";
  export function parsePeriod(v: unknown): StatsPeriod;            // lạ → "month"
  export interface StatsTx { createdAt: Date; status: "PENDING"|"CONFIRMED"|"REJECTED"|"EXPIRED"; cashbackAmount: number; shopId: string; shopName: string }
  export interface CommissionStats { period: StatsPeriod; from: Date; to: Date; total: number; confirmed: number; pending: number; cancelled: number; orderCount: number; changePct: number|null; buckets: { label: string; confirmed: number; pending: number }[]; byShop: { shopId: string; name: string; amount: number }[] }
  export function periodRange(period: StatsPeriod, now: Date, firstTxAt?: Date): { from: Date; to: Date; prevFrom?: Date; prevTo?: Date };
  export function summarize(txs: StatsTx[], period: StatsPeriod, now: Date, prevTotal?: number): CommissionStats;
  export async function getCommissionStats(userId: string, period: StatsPeriod, now?: Date): Promise<CommissionStats & { recent: RecentTx[] }>;
  ```
  Quy tắc: UTC+7 cố định; `total = confirmed + pending`; `orderCount` đếm mọi trạng thái; `byShop` theo `confirmed+pending`, giảm dần; `changePct = prevTotal ? round((total-prev)/prev*100) : null` (prev = 0 → null). Nhãn cột: day `0h,4h,…,20h`; week `T2…T7,CN`; month `Tuần 1…` (1–7, 8–14, 15–21, 22–28, 29–hết, bỏ cột 5 nếu tháng 28 ngày); year `T1…T12`; all = năm (`"2025"`…). `RecentTx = { id; shopName; orderAmount; cashbackAmount; status; createdAt }`, 5 đơn mới nhất trong kỳ.

- [ ] **Step 1: Viết test thất bại** (`node:test` + `assert/strict`), mỗi test một tên:
  - `parsePeriod falls back to month`: `parsePeriod("abc") === "month"`, `parsePeriod("week") === "week"`.
  - `summarize groups by VN day near midnight`: now = `2026-12-04T05:00Z` (04/12 12:00 VN); tx `2026-12-03T16:30Z` (03/12 23:30 VN) thuộc **hôm qua**, nên `summarize([tx],"day",now).total === 0`; tx `2026-12-03T17:30Z` (04/12 00:30 VN) → total = amount, ở bucket `"0h"`.
  - `week starts Monday, Sunday belongs to same week`: now = CN 06/12/2026 10:00 VN; tx T2 30/11 08:00 VN và CN 06/12 09:00 VN đều được tính; tx CN 29/11 → không.
  - `status grouping`: CONFIRMED 10 + PENDING 5 + REJECTED 3 + EXPIRED 2 → `confirmed 10, pending 5, cancelled 5, total 15, orderCount 4`.
  - `month buckets`: tháng 2/2027 có 4 cột; tháng 12/2026 có 5 cột, tx ngày 31 vào `"Tuần 5"`.
  - `changePct`: prev 100, total 122 → 22; prev 0 → null; period `all` → null.
  - `empty input returns zeros`: `summarize([], "all", now)` → total 0, buckets `[]`, byShop `[]`.
  - `byShop sorted desc and excludes cancelled amounts`.
- [ ] **Step 2:** `npm test` → FAIL (module not found).
- [ ] **Step 3:** Cài đặt `commission-stats.ts`. `getCommissionStats` query `prisma.transaction.findMany({ where:{ userId, createdAt:{ gte: from, lt: to } }, include:{ shop:{ select:{ name:true } } } })`, thêm 1 `aggregate` `_sum.cashbackAmount` cho kỳ trước với `status in [CONFIRMED, PENDING]`; với `all` lấy `firstTxAt` bằng `findFirst orderBy createdAt asc`.
- [ ] **Step 4:** `npm test` → tất cả PASS.
- [ ] **Step 5:** Commit `feat(stats): commission stats by period (VN timezone)`.

### Task 4: Trang `/stats` (web)

**Files:**
- Create: `app/(dashboard)/stats/page.tsx`, `components/stats/period-tabs.tsx`, `components/stats/stacked-bars.tsx`
- Modify: `app/(dashboard)/dashboard/page.tsx` (thêm thẻ "Tháng này +X₫ · Xem thống kê")

**Interfaces:**
- Consumes: `getCommissionStats`, `parsePeriod` (Task 3); `Icon`, `Mascot` (Task 2); `formatVnd` (`lib/format.ts`).
- Produces: route `/stats?period=…` (Task 7 WebView dùng).

- [ ] **Step 1:** Đọc doc Next 16 về `searchParams` (Promise) trong `node_modules/next/dist/docs/`. Page: `const { period } = await searchParams`, `auth()` → `getCommissionStats(session.user.id, parsePeriod(period))`.
- [ ] **Step 2:** Bố cục đúng artboard Web-Stats: `PeriodTabs` (các `<Link href="?period=…">`, `aria-current` cho tab chọn, nhãn Ngày/Tuần/Tháng/Năm/Tất cả); thẻ tổng `.bg-brand-gradient` ("Tổng hoàn {nhãn kỳ}", số, "{n} đơn · ±X% so với {kỳ trước}" hoặc bỏ khi null); 3 thẻ Đã duyệt (money) / Chờ duyệt / Bị huỷ (danger); `StackedBars` (div cao theo % của cột lớn nhất, confirmed màu foreground, pending màu brand, khung `overflow-x-auto`, min-w 520px); Theo cửa hàng (thanh `--brand-strong`); Đơn gần đây với badge `statusLabel`; dòng chú thích "“Chờ duyệt” có thể thay đổi hoặc bị huỷ nếu sàn không xác nhận đơn. Chỉ số dư “Đã duyệt” mới rút được."
- [ ] **Step 3:** `orderCount === 0` → khối trống: `Mascot` + "Chưa có đơn nào trong {kỳ}. Dán link sản phẩm để bắt đầu." + link `/dashboard`.
- [ ] **Step 4:** Kiểm tay đăng nhập `demo@cashback.app`, thử 5 tab + `?period=abc`, sáng/tối, rộng 390px. `npm run lint` sạch. Commit `feat(stats): commission stats page`.

### Task 5: Trang chủ, chat widget, footer, đối soát theo shop

**Files:**
- Modify: `prisma/schema.prisma` (`Shop.settlementDaysMin Int?`, `settlementDaysMax Int?`), `prisma/seed.ts` (Shopee 75/105), `app/(marketing)/page.tsx`, `components/chat-widget.tsx`, `components/site-footer.tsx`, `components/paste-link-form.tsx` (hiện "Đối soát {min}–{max} ngày" của shop khi có), `lib/chatbot/index.ts`, `lib/chatbot/rules.ts`, `app/api/chat/route.ts`, `app/(marketing)/deals/page.tsx`, `app/(dashboard)/notifications/page.tsx`
- Create: migration `prisma/migrations/20261204000000_shop_settlement_days/`, `lib/legal.ts`

**Interfaces:**
- Produces: `LEGAL: { entityName?: string; taxCode?: string; address?: string }` đọc từ `process.env.LEGAL_ENTITY_NAME/LEGAL_TAX_CODE/LEGAL_ADDRESS` (thêm vào `.env.example`); `settlementText(shop): string` trong `lib/legal.ts` → `"Đối soát 75–105 ngày"` hoặc `"Đối soát tuỳ sàn, thường 1–3 tháng"`.

- [ ] **Step 1:** Schema + `npx prisma migrate dev --name shop_settlement_days` + cập nhật seed; `npm run db:setup` chạy lại không lỗi.
- [ ] **Step 2:** `page.tsx` theo artboard Web-Home: xoá `steps` + section `#how-it-works` + nút "Xem cách hoạt động"; FAQ còn 4 câu (copy đúng artboard, câu 2 dùng "tuỳ sàn, thường 1–3 tháng"), bố cục "Hỏi nhanh" 2 cột + `<details>`; card shop ô chữ cái đầu thay `logoEmoji`, chỉ "Hoàn {from}%" (bỏ dòng "Hạng Vàng: X%" — tránh kiểu "lên tới").
- [ ] **Step 3:** `chat-widget.tsx`: nút 60px `.bg-brand-gradient`, `aria-label="Mở chat với Heo Bỏ Ống"`, icon `chat`; chấm đỏ khi chưa có `localStorage["kback-chat-seen"]`; bong bóng "Chat ngay với Heo Bỏ Ống" khi chưa có `sessionStorage["kback-chat-teaser"]`, tự ẩn 6s, nút đóng `aria-label="Đóng"`; mọi storage trong try/catch. Ẩn toàn bộ widget khi URL có `app=1` (Task 7 có tab chat riêng), trừ khi có `chat=1` thì mở sẵn panel.
- [ ] **Step 4:** Footer: bỏ link `#how-it-works`; thêm đoạn miễn trừ đúng nguyên văn spec mục 7; dòng pháp nhân chỉ khi `LEGAL.entityName` có giá trị.
- [ ] **Step 5:** `grep -rn "Bé Heo\|bé heo\|lên tới\|Lên tới" app components lib zalo-mini-app/src mobile/*.tsx` → không còn kết quả. `npm run lint && npm test` sạch. Commit `feat(web): new landing, chat FAB, settlement per shop, compliance copy`.

### Task 6: Zalo Mini App

**Files:**
- Modify: `zalo-mini-app/app-config.json` (`headerColor:"#FCC988"`, `textColor:"black"`), `src/css/app.css`, `src/components/layout.tsx`, `src/components/mascot.tsx`, `src/pages/home.tsx`, `src/pages/wallet.tsx`, `src/lib/api.ts`
- Create: `src/components/icons.tsx` (copy path từ Task 2), `src/components/chat-fab.tsx`, `src/pages/stats.tsx`, `app/api/zalo/stats/route.ts`

**Interfaces:**
- Consumes: `getCommissionStats`, `parsePeriod`; `requireZaloUser`, `zaloJson`, `zaloPreflight`, `UNAUTHORIZED_BODY` (`lib/zalo/http.ts`).
- Produces: `GET /api/zalo/stats?period=` → JSON `CommissionStats & { recent }` (Date → ISO string); `api.stats(period: StatsPeriod): Promise<StatsResponse>` trong `src/lib/api.ts`.

- [ ] **Step 1:** Route API theo mẫu `app/api/zalo/me/route.ts` (OPTIONS + GET, 401 khi không có user). Kiểm: `curl` với token mock lấy từ `POST /api/zalo/auth` → 200; không token → 401; `?period=abc` → `period:"month"`.
- [ ] **Step 2:** `app.css`: tokens sáng/tối như web, `--zmp-primary-color: #FCC988`; class `.kb-gradient`. Tối khi `document.documentElement.dataset.theme="dark"`; khởi tạo từ `getSystemInfo().zaloTheme` nếu có (try/catch), nút đổi ở trang Ví.
- [ ] **Step 3:** `layout.tsx`: BottomNavigation 4 tab Trang chủ `/` · Ưu đãi `/deals` · Thống kê `/stats` · Ví `/wallet` bằng `Icon` mới; `ChatFab` (54px, gradient, chấm đỏ, `aria-label="Chat với Heo Bỏ Ống"`) điều hướng `/chat`, ẩn trên `/chat`.
- [ ] **Step 4:** `home.tsx` theo artboard Zalo-Home (thẻ số dư tối: rút được + "+X₫ đang chờ duyệt", thẻ dán link + kết quả ước tính + "Mua qua KBack" + dòng "Ước tính theo hạng của bạn; số cuối cùng do sàn xác nhận sau {settlementText}", lưới cửa hàng chữ cái đầu). `stats.tsx` theo artboard Zalo-Stats (tab 5 kỳ, thẻ gradient, 3 KPI, cột, theo cửa hàng). `wallet.tsx`: thêm link Điều khoản `/dieu-khoan` và Chính sách bảo mật `/chinh-sach-bao-mat` (mở bằng `openWebview` tới `VITE_KBACK_API_URL`).
- [ ] **Step 5:** `npm run typecheck && npm run build` trong `zalo-mini-app` sạch; kiểm tay `http://localhost:5173` 4 tab, sáng/tối. Commit `feat(zalo): vàng mơ redesign, stats tab, chat FAB`.

### Task 7: App mobile lai (Expo)

**Files:**
- Modify: `mobile/App.tsx`, `mobile/app.json` (tên, màu splash `#FFFAF3`, icon mới), `mobile/package.json`, `mobile/README.md`
- Create: `mobile/src/tabs.tsx`, `mobile/src/web-tab.tsx`, `mobile/src/icons.tsx`, `mobile/src/clipboard-banner.tsx`, `mobile/src/hosts.ts` (chuyển `IN_APP_HOSTS`/`isInAppHost` từ App.tsx)
- Modify web: `app/(dashboard)/layout.tsx` (ẩn sidebar/top bar/bottom nav khi `?app=1`, ghi cookie `kback-app=1` để giữ trạng thái khi điều hướng)

**Interfaces:**
- Consumes: routes `/dashboard`, `/deals`, `/stats`, `/wallet`, `/dashboard?chat=1` (Task 4, 5).
- Produces: `<WebTab path: string; theme: "light"|"dark" />` — WebView tới `${KBACK_URL}${path}` có `app=1`, inject `document.documentElement.dataset.theme` trước khi tải, giữ quy tắc `isInAppHost` + `Linking.openURL`, nút back Android.

- [ ] **Step 1:** `npx expo install @react-navigation/native @react-navigation/bottom-tabs react-native-screens react-native-svg expo-clipboard` (đúng phiên bản SDK 54).
- [ ] **Step 2:** `tabs.tsx`: 5 tab Trang chủ · Ưu đãi · Chat (nút giữa 56px nổi, gradient bằng `react-native-svg` LinearGradient, viền 4px màu surface) · Thống kê · Ví; màu theo `useColorScheme()` với tokens spec; tab chọn: icon fill `#FCC988` + chữ foreground đậm.
- [ ] **Step 3:** `clipboard-banner.tsx`: khi `AppState` → `active`, `Clipboard.hasUrlAsync()` rồi `getUrlAsync()`; nếu host là shopee/lazada/tiki/tiktok (dùng lại danh sách của `lib/link-detect.ts` — copy hằng số, không import chéo) và khác link đã báo lần trước → banner "Bạn vừa sao chép link {Sàn}" + nút "Xem" mở tab Trang chủ tới `/dashboard?paste={encoded}` (`PasteLinkForm` đọc `paste` từ URL làm giá trị đầu — sửa nhỏ ở web, trong Task này).
- [ ] **Step 4:** `npx tsc --noEmit`, `npx expo-doctor`, `npx expo export --platform android --platform ios --output-dir <scratchpad>` đều sạch. Kiểm tay bằng Expo Go (QR) nếu có máy. Cập nhật README: hướng lai, push/Share Extension để đợt sau.
- [ ] **Step 5:** Commit `feat(mobile): native tabs + themed WebViews + clipboard banner`.

### Task 8: Rà soát cuối

- [ ] **Step 1:** Grep tuân thủ: `Bé Heo`, `lên tới`, `tối đa`, `logoEmoji` trong UI khách, `baseCashbackAmount` ngoài admin/affiliate → không còn ở giao diện khách.
- [ ] **Step 2:** Chạy toàn bộ: `npm run lint && npm test && npx next build`; `cd zalo-mini-app && npm run typecheck && npm run build`; mobile như Task 7 Step 4.
- [ ] **Step 3:** So từng màn với artboard (sáng + tối, 390px và 1280px); ghi lệch còn lại vào cuối spec mục "Còn lại".
- [ ] **Step 4:** Commit `chore: redesign final pass`.
