# KBack Mobile — app lai (native tabs + WebView)

Ứng dụng di động native (Android/iOS) cho KBack — một khung WebView mỏng bọc ngoài web app
KBack (self-hosted qua Docker + Cloudflare Tunnel), dùng chung **100% UI và API** với bản web. Không có logic
nghiệp vụ riêng ở đây — mọi tính năng (đăng nhập, ví, shop, admin, liên kết Telegram) hoạt động
y hệt trình duyệt, chỉ khác là chạy trong 1 app có icon riêng, không có thanh địa chỉ.

## Kiến trúc lai

- Khung điều hướng **native** (React Navigation bottom tabs, `src/tabs.tsx`): Trang chủ · Ưu đãi · Chat (nút giữa nổi 56px) · Thống kê · Ví. Mỗi tab là một `WebTab` (`src/web-tab.tsx`) riêng, giữ state khi chuyển tab, dùng chung cookie đăng nhập.
- Nội dung là web, URL thêm `?app=1`: web tự ẩn sidebar/top bar/bottom nav/header/footer/nút chat nổi (script ở `app/layout.tsx` đặt `data-app="1"`, lưu `sessionStorage kback-app`).
- Theme sáng/tối theo hệ thống: ghi `localStorage kback-theme` + `data-theme` trước khi tải trang, và inject lại khi đổi theme.
- Banner clipboard (`src/clipboard-banner.tsx`): khi app trở lại foreground, nếu clipboard có link Shopee/ShopeeFood/Lazada/Tiki (hằng số copy từ `lib/link-detect.ts`, giữ đồng bộ thủ công; TikTok Shop đang tắt) thì hiện banner; "Xem" mở tab Trang chủ tại `/dashboard?paste=...`.
- Chưa kiểm tra trên thiết bị thật (chỉ tsc, expo-doctor, expo export).

## Chưa làm (đợt sau)

- Push notification (`expo-notifications`) và Share Extension nhận link từ Share của sàn.

## Chạy thử

```bash
cd mobile
npm install
npx expo start
```

Quét mã QR bằng ứng dụng **Expo Go** (Android/iOS) để xem app chạy trên điện thoại thật, không
cần build gì cả. Hoặc nhấn `a` (Android emulator) / `i` (iOS simulator, cần macOS) trong terminal
khi `expo start` đang chạy.

## Cấu hình URL

`app.json` → `expo.extra.kbackUrl` trỏ tới `https://kback.store` (production) mặc định.
Đổi giá trị này (hoặc set biến môi trường tương ứng qua EAS) trước khi build bản phát hành.

## Danh sách host được phép mở trong WebView (`src/hosts.ts` → `IN_APP_HOSTS`)

- Host của `expo.extra.kbackUrl` — chính app KBack (tự động trích xuất từ `KBACK_URL`)
- `go.isclix.com`, `shorten.asia`, `click.accesstrade.vn` — chuỗi redirect tracking của
  AccessTrade khi bấm "Mua ngay", để link tracking chạy trọn trong WebView trước khi thoát ra
  trang sản phẩm thật

**Mọi domain khác** (shopee.vn, tiki.vn, tiktok.com...) tự động mở bằng trình duyệt/app hệ
thống thay vì render trong WebView — người dùng nên mua hàng trên app/web thật của sàn, không
phải bên trong khung WebView của KBack.

## Build & phát hành (chưa thực hiện)

Cần [EAS Build](https://docs.expo.dev/build/introduction/) (build trên cloud của Expo, không
cần Android Studio/Xcode cài đầy đủ trên máy):

```bash
npx eas login
npx eas build:configure
npx eas build --platform android   # hoặc --platform ios (cần Apple Developer Program)
npx eas submit --platform android  # đẩy lên Google Play sau khi build xong
```

Cần tài khoản Google Play Console (~25 USD một lần) và/hoặc Apple Developer Program (~99
USD/năm) trước khi submit thật lên store.
