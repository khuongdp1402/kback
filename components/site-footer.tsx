import { Logo } from "@/components/logo";
import { LEGAL } from "@/lib/legal";

export function SiteFooter() {
  return (
    <footer className="app-hide border-t border-border bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 md:grid-cols-4">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-sm text-muted-foreground">
              Mua sắm ngay hôm nay, nhận hoàn tiền thật cho mỗi đơn hàng trên các sàn TMĐT bạn
              yêu thích.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">Sản phẩm</h3>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li><a href="#shops" className="hover:text-foreground">Đối tác hoàn tiền</a></li>
              <li><a href="#faq" className="hover:text-foreground">Câu hỏi thường gặp</a></li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">Tài khoản</h3>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li><a href="/register" className="hover:text-foreground">Đăng ký</a></li>
              <li><a href="/login" className="hover:text-foreground">Đăng nhập</a></li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">Công ty</h3>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li><a href="/gioi-thieu" className="hover:text-foreground">Về KBack</a></li>
              <li><a href="/dieu-khoan" className="hover:text-foreground">Điều khoản sử dụng</a></li>
              <li><a href="/chinh-sach-bao-mat" className="hover:text-foreground">Chính sách bảo mật</a></li>
            </ul>
          </div>
        </div>
        <div className="mt-10 space-y-2 border-t border-border pt-6 text-xs leading-relaxed text-muted-foreground">
          <p className="max-w-3xl">
            KBack nhận hoa hồng tiếp thị liên kết khi bạn mua qua liên kết của chúng tôi và chia lại
            một phần cho bạn. KBack không phải đối tác chính thức của Shopee, Lazada, Tiki, TikTok
            Shop; tên thương hiệu thuộc về chủ sở hữu. Tiền hoàn chỉ được ghi nhận khi sàn xác nhận
            đơn hợp lệ.
          </p>
          {(LEGAL.entityName || LEGAL.contactEmail) && (
            <p>
              {LEGAL.entityName}
              {LEGAL.taxCode && ` · MST ${LEGAL.taxCode}`}
              {LEGAL.address && ` · ${LEGAL.address}`}
              {LEGAL.contactEmail && (
                <>
                  {LEGAL.entityName ? " · " : ""}
                  Liên hệ:{" "}
                  <a href={`mailto:${LEGAL.contactEmail}`} className="underline hover:text-foreground">
                    {LEGAL.contactEmail}
                  </a>
                </>
              )}
            </p>
          )}
          <p>© {new Date().getFullYear()} KBack</p>
        </div>
      </div>
    </footer>
  );
}
