import { prisma } from "@/lib/prisma";
import { formatVnd } from "@/lib/format";
import { getWalletSummary } from "@/lib/wallet";
import { getMembershipStatus } from "@/lib/membership";
import { createAffiliateLinkForUser } from "@/lib/create-affiliate-link";
import { estimateForUrl } from "@/lib/estimate-for-url";
import { userCashbackRate, NEW_MEMBER_SHARE } from "@/lib/cashback-rate";
import { settlementText } from "@/lib/legal";
import { statusLabel } from "@/lib/transaction-status";
import { MIN_PAYOUT_AMOUNT } from "@/lib/payout/request-payout";
import { getAppPublicUrl } from "@/lib/telegram";
import type { ChatContext, ChatReply, ChatResponder, ChatResult } from "./types";

const URL_PATTERN = /https?:\/\/\S+/i;

const DEFAULT_CHIPS = ["Hoàn bao nhiêu %?", "Bao lâu tiền về?", "Số dư của tôi", "Cách dùng KBack"];

/** Lowercase + strip Vietnamese diacritics so "số dư", "so du", "Số Dư" all match. */
function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .trim();
}

function hasAny(text: string, keywords: string[]) {
  return keywords.some((k) => text.includes(k));
}

function result(replies: ChatReply[], quickReplies: string[] = DEFAULT_CHIPS): ChatResult {
  return { replies, quickReplies };
}

function absolute(url: string) {
  return url.startsWith("/") ? `${getAppPublicUrl()}${url}` : url;
}

const LOGIN_REPLY: ChatReply = {
  text: "Heo Bỏ Ống cần bạn đăng nhập để xem thông tin này nha 🐷",
  link: { url: "/login", label: "Đăng nhập" },
};

/**
 * Rule-based "Heo Bỏ Ống" responder: keyword intents in Vietnamese (with or without diacritics).
 * Deterministic and free — it never invents numbers, every figure comes from the same helpers
 * the rest of the app uses.
 */
export class RuleBasedResponder implements ChatResponder {
  readonly name = "rules";

  async respond(message: string, ctx: ChatContext): Promise<ChatResult> {
    const raw = message.trim();
    const text = normalize(raw);

    const url = raw.match(URL_PATTERN)?.[0];
    if (url) return this.handleLink(url, ctx);

    if (hasAny(text, ["so du", "vi cua", "vi toi", "bao nhieu tien", "tien hoan cua", "xem vi"]) || text === "vi") {
      return this.handleWallet(ctx);
    }
    if (hasAny(text, ["don hang", "don cua", "trang thai", "giao dich", "don gan"])) {
      return this.handleOrders(ctx);
    }
    if (hasAny(text, ["rut tien", "rut ve", "rut", "chuyen khoan", "ngan hang"])) {
      return this.handleWithdraw();
    }
    if (hasAny(text, ["bao lau", "khi nao", "may ngay", "bao gio", "doi soat", "xac nhan"])) {
      return this.handleSettlement();
    }
    if (hasAny(text, ["huy", "khong duoc hoan", "khong thay don", "mat don", "khong ghi nhan", "bi tu choi"])) {
      return this.handleNotTracked();
    }
    if (hasAny(text, ["%", "phan tram", "ty le", "hoan bao nhieu", "san nao", "shop nao", "ho tro san", "san"])) {
      return this.handleRates(ctx);
    }
    if (hasAny(text, ["hang", "bac", "vang", "len hang", "thanh vien"])) {
      return this.handleTier(ctx);
    }
    if (hasAny(text, ["cach", "huong dan", "lam sao", "hoat dong", "dung the nao", "bat dau"])) {
      return this.handleHowTo();
    }
    if (hasAny(text, ["phi", "mat tien", "lua dao", "an toan", "uy tin", "tin duoc"])) {
      return this.handleTrust();
    }
    if (/\b(chao|hello|hi|alo|hey)\b/.test(text) || text.length <= 2) {
      return result([
        {
          text: "Chào bạn, mình là Heo Bỏ Ống của KBack 🐷💰 Dán link sản phẩm Shopee, Lazada, Tiki vào đây, mình báo ngay bạn được hoàn bao nhiêu tiền!",
        },
      ]);
    }

    return result([
      {
        text: "Heo Bỏ Ống chưa hiểu câu này 😅 Bạn thử dán link sản phẩm, hoặc chọn một câu hỏi bên dưới nhé.",
      },
    ]);
  }

  private async handleLink(url: string, ctx: ChatContext): Promise<ChatResult> {
    if (ctx.userId) {
      const created = await createAffiliateLinkForUser(ctx.userId, url);
      if (!created.ok) {
        return result([
          {
            text:
              created.error === "unrecognized"
                ? "Link này chưa thuộc sàn KBack hỗ trợ. Hiện có Shopee, Lazada, Tiki và ShopeeFood nha."
                : "Sàn này tạm thời chưa nhận hoàn tiền, bạn thử lại sau nhé.",
          },
        ]);
      }
      return result(
        [
          { text: `Có ngay! Đây là link hoàn tiền ${created.shopName} của bạn 🎉`, estimate: created.estimate },
          {
            text: "Bấm Mua ngay rồi thanh toán luôn nhé — đừng mở link sản phẩm khác xen giữa kẻo mất hoàn tiền.",
            link: { url: absolute(created.trackedUrl), label: "Mua ngay" },
          },
        ],
        ["Bao lâu tiền về?", "Vì sao đơn bị huỷ hoàn?", "Số dư của tôi"],
      );
    }

    const estimated = await estimateForUrl(url);
    if (!estimated.ok) return result([{ text: estimated.error }]);
    return result(
      [
        { text: `Sản phẩm ${estimated.estimate.shopName} này được hoàn nè 👇`, estimate: estimated.estimate },
        {
          text: "Tạo tài khoản miễn phí (chưa tới 1 phút) để lấy link hoàn tiền nhé!",
          link: { url: `/register?url=${encodeURIComponent(url)}`, label: "Lấy link hoàn tiền" },
        },
      ],
      ["Bao lâu tiền về?", "Có mất phí không?"],
    );
  }

  private async handleWallet(ctx: ChatContext): Promise<ChatResult> {
    if (!ctx.userId) return result([LOGIN_REPLY]);
    const w = await getWalletSummary(ctx.userId);
    return result(
      [
        {
          text: `💰 Số dư có thể rút: ${formatVnd(w.availableBalance)}\n⏳ Đang chờ sàn xác nhận: ${formatVnd(w.pendingBalance)}\n✅ Đã rút: ${formatVnd(w.paidOut)}`,
          link: ctx.channel === "web" ? { url: "/wallet", label: "Mở Ví" } : undefined,
        },
      ],
      ["Đơn hàng của tôi", "Rút tiền thế nào?", "Bao lâu tiền về?"],
    );
  }

  private async handleOrders(ctx: ChatContext): Promise<ChatResult> {
    if (!ctx.userId) return result([LOGIN_REPLY]);
    const txs = await prisma.transaction.findMany({
      where: { userId: ctx.userId },
      include: { shop: { select: { name: true, logoEmoji: true } } },
      orderBy: { createdAt: "desc" },
      take: 3,
    });
    if (txs.length === 0) {
      return result([
        {
          text: "Bạn chưa có đơn nào được ghi nhận. Sau khi mua qua link KBack, đơn thường hiện ở đây trong vài giờ đến 1–2 ngày nhé.",
        },
      ]);
    }
    const lines = txs.map(
      (t) => `${t.shop.logoEmoji} ${t.shop.name}: +${formatVnd(t.cashbackAmount)} — ${statusLabel(t.status)}`,
    );
    return result(
      [
        {
          text: `3 đơn gần nhất của bạn:\n${lines.join("\n")}`,
          link: ctx.channel === "web" ? { url: "/transactions", label: "Xem tất cả" } : undefined,
        },
      ],
      ["Bao lâu tiền về?", "Vì sao đơn bị huỷ hoàn?", "Số dư của tôi"],
    );
  }

  private handleWithdraw(): ChatResult {
    return result(
      [
        {
          text: `Khi số dư có thể rút từ ${formatVnd(MIN_PAYOUT_AMOUNT)}, bạn vào Ví → Rút tiền, nhập số tài khoản ngân hàng là xong. Tiền chuyển về tài khoản của chính bạn.`,
        },
      ],
      ["Số dư của tôi", "Bao lâu tiền về?"],
    );
  }

  private async handleSettlement(): Promise<ChatResult> {
    const shops = await prisma.shop.findMany({ select: { name: true, settlementDaysMin: true, settlementDaysMax: true }, orderBy: { name: "asc" } });
    const lines = shops.map((s) => `• ${s.name}: ${settlementText(s)}`);
    return result(
      [
        {
          text: `Đơn hiện "chờ xác nhận" ngay khi sàn ghi nhận. Sàn cần hết hạn đổi trả + đối soát mới xác nhận:\n${lines.join("\n")}\nSau đó tiền vào số dư và rút được ngay.`,
        },
      ],
      ["Vì sao đơn bị huỷ hoàn?", "Số dư của tôi"],
    );
  }

  private handleNotTracked(): ChatResult {
    return result(
      [
        {
          text: "Đơn có thể không được hoàn khi:\n• Đơn bị huỷ hoặc trả hàng\n• Bạn mở link sản phẩm khác (hoặc app khác) trước khi thanh toán\n• Dùng voucher/kênh mà sàn không tính hoa hồng\n• Mua hàng thuộc ngành sàn không trả hoa hồng\nMẹo: dán link vào KBack → bấm Mua ngay → thanh toán liền.",
        },
      ],
      ["Cách dùng KBack", "Bao lâu tiền về?"],
    );
  }

  private async handleRates(ctx: ChatContext): Promise<ChatResult> {
    const [shops, membership] = await Promise.all([
      prisma.shop.findMany({ orderBy: { cashbackRate: "desc" } }),
      ctx.userId ? getMembershipStatus(ctx.userId) : Promise.resolve(null),
    ]);
    const share = membership?.shareRate ?? NEW_MEMBER_SHARE;
    const lines = shops.map((s) => `${s.logoEmoji} ${s.name}: ${userCashbackRate(s.cashbackRate, share)}%`);
    return result(
      [
        {
          text: `Mức bạn được hoàn${membership ? ` (hạng ${membership.label})` : ""}:\n${lines.join("\n")}\nMuốn biết chính xác? Dán link sản phẩm vào đây nhé!`,
        },
      ],
      ["Lên hạng thế nào?", "Bao lâu tiền về?"],
    );
  }

  private async handleTier(ctx: ChatContext): Promise<ChatResult> {
    if (!ctx.userId) {
      return result([
        {
          text: "KBack có 3 hạng: Thành viên nhận 70%, Bạc 75%, Vàng 80% hoa hồng sàn trả. Hạng tăng theo tổng giá trị đơn đã xác nhận của chính bạn.",
        },
      ]);
    }
    const m = await getMembershipStatus(ctx.userId);
    return result([
      {
        text: m.next
          ? `Bạn đang ở hạng ${m.label} (nhận ${Math.round(m.shareRate * 100)}% hoa hồng). Mua thêm ${formatVnd(m.amountToNextTier)} đơn đã xác nhận để lên hạng ${m.next.label}.`
          : `Bạn đang ở hạng cao nhất ${m.label} — nhận ${Math.round(m.shareRate * 100)}% hoa hồng 🎉`,
      },
    ]);
  }

  private handleHowTo(): ChatResult {
    return result(
      [
        {
          text: "Chỉ 3 bước:\n1️⃣ Trong app Shopee/Lazada/Tiki: bấm Chia sẻ → Sao chép liên kết\n2️⃣ Dán vào KBack (hoặc gửi cho Heo Bỏ Ống) → biết ngay được hoàn bao nhiêu\n3️⃣ Bấm Mua ngay, thanh toán như bình thường. Tiền hoàn về Ví khi sàn xác nhận đơn.",
        },
      ],
      ["Hoàn bao nhiêu %?", "Bao lâu tiền về?", "Có mất phí không?"],
    );
  }

  private handleTrust(): ChatResult {
    return result([
      {
        text: "Hoàn toàn miễn phí, giá sản phẩm không đổi. Sàn trả hoa hồng giới thiệu cho KBack, KBack chia lại phần lớn (70–80%) cho bạn. Bạn không phải nạp tiền hay mời ai cả.",
      },
    ]);
  }
}
