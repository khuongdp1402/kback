import { Box, Text } from "zmp-ui";
import { openKbackPage } from "../lib/open-link";

/** Affiliate disclaimer (spec §7) + Terms/Privacy links. Rendered regardless of data load state. */
export function LegalFooter() {
  return (
    <>
      <Text size="xxSmall" className="kb-muted kb-mt8">
        KBack nhận hoa hồng tiếp thị liên kết khi bạn mua qua liên kết của chúng tôi và chia lại một phần cho
        bạn. KBack không phải đối tác chính thức của Shopee, Lazada, Tiki, TikTok Shop; tên thương hiệu thuộc
        về chủ sở hữu. Tiền hoàn chỉ được ghi nhận khi sàn xác nhận đơn hợp lệ.
      </Text>
      <Box flex justifyContent="center" className="kb-row-gap kb-mt8">
        <button type="button" className="kb-link" onClick={() => void openKbackPage("/dieu-khoan")}>
          Điều khoản
        </button>
        <button type="button" className="kb-link" onClick={() => void openKbackPage("/chinh-sach-bao-mat")}>
          Chính sách bảo mật
        </button>
      </Box>
    </>
  );
}
