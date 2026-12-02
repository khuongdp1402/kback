# Affiliate Shopee cho KBack: Shopee trực tiếp (chính) và Rentracks (dự phòng)

> Tra cứu ngày 02/12/2026. Mục nào ghi **(chưa xác minh)** thì trang công khai không nói rõ. Hai
> trang điều khoản Shopee Affiliate trả lỗi HTTP 503 trong lúc tra cứu, nên các điều khoản về hoàn tiền
> chưa đọc được nguyên văn.

## A. Đường chính: Shopee Affiliate trực tiếp

**Thứ tự triển khai:**

1. **Đăng ký Shopee Affiliate** tại <https://affiliate.shopee.vn>: đăng nhập bằng tài khoản Shopee, điền
   thông tin và kênh (website `https://kback.store`, Zalo Mini App), rồi gửi đơn. Nên dùng **tài khoản
   doanh nghiệp hoặc hộ kinh doanh** (xem mục thuế bên dưới).
2. **Hỏi Shopee bằng văn bản** (kênh hỗ trợ trong trang affiliate) trước khi chạy thật:
   *"KBack là website và Zalo Mini App hoàn tiền: người dùng nhận link affiliate riêng, KBack chia lại
   70–80% hoa hồng cho người mua. Mô hình này có được phép không? Có điều kiện gì?"*
   Lưu lại câu trả lời. Nếu Shopee **không cho phép** thì quay về đường Rentracks (phần B), vì Shopee có thể
   thu hồi hoa hồng và khoá tài khoản.
3. **Xin quyền Open API.** Đây là bước riêng sau khi có tài khoản affiliate: vào mục Open API trong trang
   affiliate (hoặc <https://affiliate.shopee.vn/open_api/list>) để lấy **App ID / Secret**. Điều kiện duyệt
   không được công bố (chưa xác minh).
4. Điền vào `.env`: `SHOPEE_AFFILIATE_APP_ID`, `SHOPEE_AFFILIATE_SECRET`, `CRON_SECRET`.
5. **Kiểm tra bằng tài khoản thật:** chạy `npm run shopee:check -- https://shopee.vn/<link-sản-phẩm>`.
   Script này kiểm tra Shopee chấp nhận chữ ký request, link rút gọn được tạo ra, và báo cáo đơn đọc được
   với các trường mà KBack dùng. Nếu báo lỗi, đối chiếu với API Explorer
   <https://open-api.affiliate.shopee.vn/explorer/v2> rồi sửa `lib/affiliate/shopee-direct.ts`.
6. Bật `LEGAL_COMPLIANCE_CONFIRMED="true"` (sau khi xong checklist pháp lý), rồi vào **/admin/shops**, sửa
   shop Shopee và chọn **Mạng affiliate = Shopee Affiliate (trực tiếp)**. ShopeeFood làm tương tự nếu
   Shopee Affiliate hỗ trợ link ShopeeFood (chưa xác minh).
7. Deploy cả service `cron` trong `docker-compose.yml`. Shopee không gửi postback; service này kéo báo cáo
   đơn 30 phút/lần.
8. Test một đơn nhỏ thật: đơn phải hiện "chờ xác nhận" trong Ví sau lần đồng bộ kế tiếp (tối đa 30 phút).

**Thuế khi đi trực tiếp (quan trọng với mô hình hoàn tiền):**
- Từ thông báo của Shopee tháng 10/2026 (theo Công văn 7403/CT-TMĐT), thu nhập affiliate của **cá nhân**
  được tính là **thu nhập kinh doanh**. Cá nhân có doanh thu năm trên 1 tỷ đồng phải dùng hoá đơn điện tử
  (Nghị định 254/2026/NĐ-CP). Các mốc khai báo tháng 10–11/2026 đã qua, nên cần xem thông báo mới nhất
  trong trang Shopee Affiliate.
- KBack trả lại 70–80% hoa hồng cho người dùng. Nếu đứng tên **cá nhân**, doanh thu tính thuế là **100%
  hoa hồng**, dù bạn chỉ giữ lại 20–30%. Nên đứng tên **doanh nghiệp hoặc hộ kinh doanh** để khoản chi
  hoàn tiền cho người dùng được hạch toán là chi phí. Hỏi kế toán trước khi chạy số lớn.

**Rủi ro cần biết:** Shopee cấm tự mua hoặc buff đơn qua link của chính mình, và phát hiện qua địa chỉ,
IP, thiết bị trùng nhau. Người dùng KBack mua bằng link riêng của họ, nhưng tất cả đơn vẫn nằm dưới **một
tài khoản affiliate của KBack**. Vì vậy câu trả lời bằng văn bản ở bước 2 là bắt buộc.

---

## B. Dự phòng: Rentracks

## 0. Vì sao chọn Rentracks cho Shopee

- **Có sẵn loại kênh hoàn tiền.** Form đăng ký publisher có mục *Cách thức chạy affiliate* với lựa
  chọn **"Coupon/Deal Cashback/Loyalty"**, tức là mô hình hoàn tiền như KBack được khai báo
  công khai, không phải lách luật.
- **Có API cho ứng dụng hoàn tiền.** Trang publisher ghi rõ họ có *API cho đơn vị vận hành
  network hoặc ứng dụng hoàn tiền/tích điểm*, kèm deeplink, chuyển link tự động, data feed và coupon feed.
- **Thanh toán:** rút từ **120.000đ**, có **8 kỳ thanh toán/tháng** (theo trang publisher).
- **Shopee:** logo Shopee nằm trong danh sách nhãn hàng của Rentracks. Tuy vậy, **tên chiến dịch, mức
  hoa hồng và việc Shopee có duyệt kênh cashback hay không không được công bố** (chưa xác minh).
  Phải hỏi AM ở bước 3.

Không nên dùng tài khoản Shopee Affiliate cá nhân cho KBack. Điều khoản Shopee loại các đơn
"có dấu hiệu vi phạm chính sách", và các tài liệu bên ngoài cảnh báo Shopee gắn cờ những tài khoản
có tỷ lệ chuyển đổi bất thường. Đi qua một network có chiến dịch cho phép cashback sẽ an toàn hơn.

## 1. Chuẩn bị trước khi đăng ký

| Cần có | Ghi chú |
|---|---|
| Email riêng cho việc kinh doanh | Dùng để đăng nhập và nhận thông báo đối soát |
| Số điện thoại | AM sẽ gọi hoặc nhắn Zalo để xác minh |
| **Kênh đã chạy được** | Website `https://kback.store` (trang chủ, `/deals`, điều khoản, chính sách bảo mật) và link Zalo Mini App nếu đã có |
| Loại tài khoản | **Công ty** nếu có giấy phép kinh doanh (khuyến nghị cho KBack), nếu chưa có thì chọn **Cá nhân** |
| Thông tin thuế, ngân hàng | Form đăng ký không hỏi, nhưng sẽ cần khi nhận tiền (chưa xác minh thời điểm) |

**Mẹo để dễ được duyệt:**
- Website phải đang hoạt động và có trang giải thích rõ cách hoàn tiền (KBack đã có: FAQ, "Cách hoạt động").
- Có trang Điều khoản và Chính sách bảo mật (đã có `/dieu-khoan`, `/chinh-sach-bao-mat`).
- Mô tả trung thực: *"Ứng dụng hoàn tiền: người dùng dán link sản phẩm, nhận link tracking riêng, KBack
  chia lại 70–80% hoa hồng cho người mua. Kênh: website + Zalo Mini App + Telegram bot."*

## 2. Đăng ký tài khoản publisher

1. Mở form đăng ký: <https://manage.rentracksw.com/form/terms_of_service/publisher?lang=vn>
   (giới thiệu chung ở <https://rentracks.com.vn/publisher>).
2. Đọc và đồng ý điều khoản (<https://rentracks.com.vn/dieu-khoan-dich-vu-rentracks-danh-cho-doi-tac-publishers>).
3. Điền form:
   - **Loại tài khoản:** Công ty (điền tên công ty) hoặc Cá nhân.
   - Email, mật khẩu, họ tên, số điện thoại, địa chỉ, quốc gia.
   - **Website/kênh:** `https://kback.store`.
   - **Cách thức chạy affiliate:** chọn **Coupon/Deal Cashback/Loyalty**.
   - **Ngành hàng quan tâm:** Ecommerce (thêm các ngành khác nếu muốn mở rộng sau này).
4. Gửi form và chờ duyệt. Rentracks có toàn quyền chấp nhận hoặc từ chối (Điều 2.2), và mỗi kênh phải được
   đăng ký, duyệt trước khi dùng (Điều 1.6, 3.3). Thời gian duyệt không được công bố.
5. Sau khi được duyệt, đăng nhập tại <https://manage.rentracksw.com/manage/login?lang=vn>.
6. Bổ sung **thông tin thanh toán** (ngân hàng, MST/CCCD) trong trang quản lý. Thông tin cá nhân phải
   đầy đủ, chính xác (Điều 4.20).

## 3. Xin chạy chiến dịch Shopee: gửi cho AM

Liên hệ Rentracks qua email **asp@rentracks.com.vn**, Zalo OA <https://zalo.me/2836699997837659292>
hoặc hotline **(028) 6264 7049 / 6264 6107**. Có thể dùng mẫu sau:

> Chào Rentracks, mình là [tên], publisher ID [ID], vận hành **KBack** (https://kback.store), một ứng
> dụng hoàn tiền trên web, Zalo Mini App và Telegram. Mình muốn đăng ký chiến dịch **Shopee** (và
> Lazada/Tiki/TikTok Shop nếu có). Nhờ anh/chị cho biết:
> 1. Chiến dịch Shopee có **cho phép kênh cashback/hoàn tiền** không? Có điều kiện gì (không hiển thị
>    % hoa hồng sàn, không chạy ads từ khoá thương hiệu, v.v.)?
> 2. Mức hoa hồng theo ngành hàng, thời gian cookie, và chu kỳ duyệt đơn (bao nhiêu ngày)?
> 3. **Tài liệu API cho ứng dụng hoàn tiền**:
>    - API tạo deeplink (hoặc định dạng link tracking thủ công);
>    - **tên tham số sub-id/user-id** để gắn mã người dùng vào link;
>    - **postback (S2S)**: URL callback, các trường gửi về (mã đơn, trạng thái, giá trị đơn,
>      hoa hồng, sub-id), có ký bảo mật không;
>    - API hoặc báo cáo đơn để đối soát.
> 4. Quy định xuất hoá đơn VAT nếu là công ty.

## 4. Cắm Rentracks vào KBack (sau khi AM gửi spec)

Code đã sẵn sàng (`lib/affiliate/rentracks.ts`), chỉ cần điền cấu hình vào `.env` hoặc `.env.docker`:

```env
LEGAL_COMPLIANCE_CONFIRMED="true"        # chỉ bật sau khi xong checklist pháp lý trong README
AFFILIATE_PROVIDER="accesstrade"         # mạng mặc định cho các sàn khác
# Mẫu link Rentracks: {url} = link sản phẩm (đã encode), {subId} = mã click KBack,
# {campaignId} = Campaign ID nhập trong /admin/shops
RENTRACKS_LINK_TEMPLATE="https://<host-AM-cung-cấp>/...?<tham-số-chiến-dịch>={campaignId}&<tham-số-url>={url}&<tham-số-subid>={subId}"
AFFILIATE_WEBHOOK_SECRET="<chuỗi ngẫu nhiên dài>"
# Tên trường postback theo spec của AM (bỏ trống thì KBack thử các tên phổ biến)
RENTRACKS_PB_SUBID=""
RENTRACKS_PB_ORDER=""
RENTRACKS_PB_AMOUNT=""
RENTRACKS_PB_COMMISSION=""
RENTRACKS_PB_STATUS=""
```

Sau đó:

1. Vào **/admin/shops**, sửa shop Shopee: chọn **Mạng affiliate = Rentracks** và nhập **Campaign ID
   mạng khác** (ID chiến dịch Shopee trên Rentracks). Các shop khác giữ nguyên AccessTrade.
2. Gửi AM **postback URL** sau:
   ```
   https://kback.store/api/webhooks/affiliate?provider=rentracks&secret=<AFFILIATE_WEBHOOK_SECRET>
   ```
   Endpoint này nhận cả GET (query string) lẫn POST (JSON hoặc form).
3. Nếu Rentracks trả trạng thái bằng mã số hoặc từ khác, đối chiếu với `parseConversionPayload` trong
   `lib/affiliate/rentracks.ts`. Hiện code hiểu `approved/confirmed/valid/1` là đã xác nhận và
   `rejected/cancelled/invalid/2/-1` là bị huỷ; giá trị khác được coi là đang chờ.
4. **Test thật một đơn nhỏ:** dán link Shopee trong KBack, mua, rồi kiểm tra trang **Ví** hiện đơn
   "chờ xác nhận" và có thông báo "Đã ghi nhận đơn hàng".
5. Nếu Rentracks cấp **API deeplink** thay vì mẫu link, chỉ cần sửa hàm `createDeepLink` trong
   `lib/affiliate/rentracks.ts`; phần còn lại của app không phải đổi.

## 5. Thuế và thanh toán (theo Rentracks)

- **Cá nhân:** bị khấu trừ **10% thuế TNCN** sau mỗi kỳ thanh toán. Nếu tổng thu nhập trong tháng
  **dưới 5.000.000đ** thì được hoàn lại 10% vào cuối tháng; **từ 5.000.000đ** trở lên thì khoản này
  tính là thuế đã nộp thay, và Rentracks cấp chứng từ khấu trừ khi quyết toán
  (<https://rentracks.com.vn/huong-dan-quyet-toan-thue-va-hoan-thue-2026/>).
- **Công ty:** tự chịu nghĩa vụ VAT/TNDN (Điều 7.5). Thủ tục hoá đơn chưa được công bố (chưa xác minh).
- Rentracks chỉ trả tiền sau khi nhãn hàng đã thanh toán cho họ (Điều 6.4), và có quyền điều chỉnh
  thời điểm thanh toán (Điều 6.2).

## 6. Điều cấm cần nhớ (vi phạm có thể bị khoá tài khoản hoặc mất hoa hồng)

- Chạy quảng cáo từ khoá tìm kiếm có tên Rentracks, và từ khoá thương hiệu nếu nhãn hàng cấm (Điều 4.7).
- Pop-up, pop-under, iFrame, tự động chuyển hướng, nhồi cookie, postview, ép cài app (Điều 4.9).
  KBack chỉ tạo link khi người dùng bấm, đúng với quy định này.
- Mạng xã hội chỉ được dùng khi đăng ký trước, mỗi kênh một fanpage (Điều 4.8). Nếu chia sẻ Deal hot lên
  Facebook/Zalo, hãy khai báo kênh đó với Rentracks.
- **Không liên hệ trực tiếp nhãn hàng** để vòng qua Rentracks. Mức phạt là 2 năm hoa hồng (Điều 4.19).
- Đơn bị huỷ, trả hàng hoặc gian lận sẽ bị trừ hoa hồng (Điều 1.8), và nhãn hàng có quyền từ chối đơn mà
  không cần giải thích (Điều 1.10). Vì vậy KBack chỉ cho rút tiền khi đơn đã **được xác nhận**.

## 7. Chuyển đổi giữa hai đường

Mỗi shop chọn mạng affiliate riêng trong **/admin/shops**, đổi lúc nào cũng được. Link cũ vẫn được ghi nhận
đúng, vì mỗi click đã lưu mạng nào tạo ra nó. Có thể chạy Shopee trực tiếp làm chính, và nếu Shopee từ
chối mô hình hoàn tiền thì chuyển shop Shopee sang Rentracks.

## Nguồn

- Trang publisher: <https://rentracks.com.vn/publisher>
- Điều khoản publisher: <https://rentracks.com.vn/dieu-khoan-dich-vu-rentracks-danh-cho-doi-tac-publishers>
- Thuế TNCN: <https://rentracks.com.vn/huong-dan-quyet-toan-thue-va-hoan-thue-2026/>
- Điều khoản Shopee Affiliate (bản 01/12/2025): <https://shopee.vn/affiliate/kol-dieu-khoan-tham-gia-update-01-12-2025/>
- Thuế affiliate 10/2026 (tổng hợp): <https://techcombank.com/thong-tin/blog/affiliate-shopee>
- Open API (tài liệu cộng đồng, cần đối chiếu API Explorer): <https://github.com/guilhermegta52/shopee-aff>, <https://github.com/ngmduc2012/my_shopee_api>
