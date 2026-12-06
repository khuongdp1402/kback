import { Card } from "@/components/ui/card";
import { LEGAL } from "@/lib/legal";

export const dynamic = "force-dynamic";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold text-foreground">Về KBack</h1>
      <p className="mt-3 text-muted-foreground">
        Cách KBack hoạt động và vì sao mô hình hoàn tiền của chúng tôi minh bạch, hợp pháp.
      </p>

      <Card className="mt-8 space-y-4 p-6 text-sm leading-relaxed text-foreground">
        <p>
          KBack là nền tảng tiếp thị liên kết (affiliate marketing), kết nối người mua sắm với
          các sàn thương mại điện tử đối tác. Khi bạn mua hàng qua liên kết của KBack, sàn TMĐT
          trả cho KBack một khoản hoa hồng affiliate cho đơn hàng đó. KBack chia lại phần lớn
          khoản hoa hồng này cho chính bạn dưới dạng tiền hoàn — đây là mô hình cùng loại với các
          nền tảng hoàn tiền quốc tế đang hoạt động hợp pháp tại Việt Nam.
        </p>
        <h2 className="pt-2 text-base font-semibold text-foreground">
          Nguyên tắc hoạt động của KBack
        </h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Tiền hoàn luôn gắn với một đơn hàng thật, đã được sàn TMĐT xác nhận — không có khái
            niệm &quot;tiền ảo&quot; hay &quot;điểm quy đổi&quot; không rõ nguồn gốc.
          </li>
          <li>
            Hạng thành viên (Thành viên / Bạc / Vàng) chỉ tính theo{" "}
            <strong>tổng giá trị đơn hàng chính bạn đã mua</strong>, quyết định tỷ lệ hoa hồng bạn
            được chia lại cho các đơn hàng tiếp theo của chính bạn.
          </li>
          <li>
            KBack <strong>không</strong> có chương trình mời bạn bè, không trả thưởng khi bạn
            giới thiệu người khác, và không có cơ chế hưởng hoa hồng từ đơn hàng của người dùng
            khác dưới bất kỳ hình thức nào.
          </li>
          <li>Không yêu cầu nạp tiền, đặt cọc hay mua gói thành viên để bắt đầu sử dụng.</li>
        </ul>
        <h2 className="pt-2 text-base font-semibold text-foreground">Thông tin vận hành & liên hệ</h2>
        {LEGAL.entityName || LEGAL.contactEmail ? (
          <ul className="list-disc space-y-1.5 pl-5 text-muted-foreground">
            {LEGAL.entityName && (
              <li>
                Đơn vị / Người vận hành: <strong className="text-foreground">{LEGAL.entityName}</strong>
              </li>
            )}
            {LEGAL.taxCode && (
              <li>
                Mã số thuế: <strong className="text-foreground">{LEGAL.taxCode}</strong>
              </li>
            )}
            {LEGAL.address && (
              <li>
                Địa chỉ: <strong className="text-foreground">{LEGAL.address}</strong>
              </li>
            )}
            {LEGAL.contactEmail && (
              <li>
                Email hỗ trợ:{" "}
                <a
                  href={`mailto:${LEGAL.contactEmail}`}
                  className="font-medium text-foreground underline"
                >
                  {LEGAL.contactEmail}
                </a>
              </li>
            )}
          </ul>
        ) : (
          <p className="text-muted-foreground">
            [Điền thông tin vận hành trong biến môi trường LEGAL_ENTITY_NAME / LEGAL_CONTACT_EMAIL.]
          </p>
        )}
      </Card>
    </div>
  );
}
