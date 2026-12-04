import { LinkButton } from "@/components/ui/button";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { Mascot } from "@/components/mascot";
import { PasteLinkForm } from "@/components/paste-link-form";
import { prisma } from "@/lib/prisma";
import { formatVnd } from "@/lib/format";
import { estimateCashbackVnd, NEW_MEMBER_SHARE, publicRateRange } from "@/lib/cashback-rate";

const faqs = [
  {
    q: "Tỷ lệ hiển thị có phải số tôi thực nhận?",
    a: "Có. Đó là mức bạn nhận ở hạng hiện tại — không phải “tối đa”, không phải hoa hồng sàn trả cho KBack.",
  },
  {
    q: "Bao lâu tiền về ví?",
    a: "Đơn hiện “chờ duyệt” ngay khi sàn ghi nhận. Sàn xác nhận tuỳ sàn, thường 1–3 tháng, sau đó tiền chuyển sang số dư rút được.",
  },
  {
    q: "Vì sao đơn bị huỷ hoàn tiền?",
    a: "Đơn trả hàng/huỷ, mở link khác trước khi thanh toán, hoặc dùng mã giảm giá không áp dụng hoa hồng thì sàn không trả hoa hồng.",
  },
  {
    q: "Có mất phí hay mua đắt hơn không?",
    a: "Không. Giá giống hệt mua trực tiếp; tiền hoàn là phần hoa hồng KBack chia lại cho bạn.",
  },
];

export const revalidate = 300;

const FALLBACK_SHOPS = [
  { id: "shopee", name: "Shopee", logoEmoji: "🛒", cashbackRate: 1.8 },
  { id: "lazada", name: "Lazada", logoEmoji: "🛍️", cashbackRate: 3.8 },
  { id: "tiki", name: "Tiki", logoEmoji: "📚", cashbackRate: 3.2 },
  { id: "shopeefood", name: "ShopeeFood", logoEmoji: "🍜", cashbackRate: 6.0 },
];

const EXAMPLE_ORDER = 500_000;

export default async function LandingPage() {
  let shops: { id: string; name: string; logoEmoji: string; cashbackRate: number }[] =
    FALLBACK_SHOPS;
  try {
    const dbShops = await prisma.shop.findMany({
      orderBy: { cashbackRate: "desc" },
      select: { id: true, name: true, logoEmoji: true, cashbackRate: true },
    });
    if (dbShops.length > 0) {
      shops = dbShops;
    }
  } catch (err) {
    console.error("[landing] Failed to load shops from DB, using fallback list:", err);
  }

  // Illustrative example uses the most common marketplace (Shopee) if present, at the
  // new-member rate — i.e. what a visitor would actually get right after signing up.
  const exampleShop = shops.find((s) => s.name.toLowerCase() === "shopee") ?? shops[0];
  const exampleRate = exampleShop ? publicRateRange(exampleShop.cashbackRate).from : 0;
  const exampleCashback = exampleShop
    ? estimateCashbackVnd(EXAMPLE_ORDER, exampleShop.cashbackRate, NEW_MEMBER_SHARE)
    : 0;

  return (
    <>
      {/* Hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-12 pt-16 sm:px-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-5 text-center lg:text-left">
          <span className="self-center rounded-full bg-brand-soft px-3.5 py-1.5 text-[13px] font-semibold text-brand-text lg:self-start">
            Biết trước được hoàn bao nhiêu — trước khi mua
          </span>
          <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-[56px]">
            Mua sắm như thường,
            <br />
            nhận <span className="bg-linear-to-b from-transparent from-60% to-brand to-60% px-0.5">hoàn tiền thật</span>
          </h1>
          <p className="mx-auto max-w-xl text-lg text-muted-foreground lg:mx-0">
            Dán link sản phẩm để xem số tiền bạn thực nhận. Giá không đổi, không tốn phí.
          </p>
          <div className="max-w-2xl">
            <PasteLinkForm mode="public" />
          </div>
          <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-muted-foreground lg:justify-start">
            <li className="flex items-center gap-1.5">
              <Icon name="shield" className="h-[18px] w-[18px] text-money" />
              Không cần đăng nhập để xem
            </li>
            <li className="flex items-center gap-1.5">
              <Icon name="clock" className="h-[18px] w-[18px] text-money" />
              Đối soát tuỳ sàn, thường 1–3 tháng
            </li>
            <li className="flex items-center gap-1.5">
              <Icon name="bank" className="h-[18px] w-[18px] text-money" />
              Rút về mọi ngân hàng
            </li>
          </ul>
          <div className="flex justify-center lg:justify-start">
            <LinkButton href="/register" variant="secondary" size="md">
              Đăng ký miễn phí
            </LinkButton>
          </div>
        </div>

        {/* Hero visual: Heo Bỏ Ống mascot + illustration computed from real rates */}
        {exampleShop && (
          <div className="mx-auto w-full max-w-sm lg:mx-0">
            <div className="relative flex aspect-square items-center justify-center rounded-[3rem] bg-brand-soft">
              <Mascot className="h-3/4 w-3/4" />
              <div className="absolute -left-2 top-10 rounded-2xl border border-border bg-surface p-3 shadow-lg sm:-left-5">
                <p className="text-xs text-muted-foreground">
                  Đơn minh hoạ {formatVnd(EXAMPLE_ORDER)}
                </p>
                <p className="font-display text-[22px] tabular-nums text-money">
                  +{formatVnd(exampleCashback)}
                </p>
              </div>
              <div className="absolute -right-2 bottom-12 rounded-2xl border border-border bg-surface p-3 shadow-lg sm:-right-4">
                <p className="text-xs text-muted-foreground">Bạn thực nhận</p>
                <p className="font-display text-[22px] tabular-nums text-foreground">{exampleRate}%</p>
              </div>
            </div>
            <p className="mt-3 text-center text-xs text-muted-foreground">
              Minh hoạ theo {exampleShop.name}, hạng Thành viên; số thực tế tuỳ ngành hàng và giá trị đơn.
            </p>
          </div>
        )}
      </section>

      {/* Shops */}
      <section id="shops" className="mx-auto flex max-w-6xl flex-col gap-5 px-4 pb-14 pt-6 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-[28px] font-extrabold tracking-tight text-foreground">
              Tỷ lệ bạn thực nhận
            </h2>
            <p className="mt-1.5 text-[15px] text-muted-foreground">
              Mức của hạng Thành viên. Số thật tuỳ ngành hàng, hiển thị khi dán link.
            </p>
          </div>
          <Link href="/deals" className="text-[15px] font-semibold text-brand-text hover:opacity-80">
            Xem ưu đãi →
          </Link>
        </div>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3.5">
          {shops.map((shop) => {
            const range = publicRateRange(shop.cashbackRate);
            return (
              <div
                key={shop.id}
                className="flex items-center gap-3.5 rounded-[18px] border border-border bg-surface p-4"
              >
                <span
                  aria-hidden="true"
                  className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-surface-muted text-lg font-extrabold text-foreground"
                >
                  {shop.name.charAt(0).toUpperCase()}
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="text-[15px] font-bold text-foreground">{shop.name}</span>
                  <span className="text-sm font-semibold tabular-nums text-money">
                    Hoàn {range.from}%
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-y border-border bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap gap-10 px-4 py-14 sm:px-6">
          <div className="flex flex-1 basis-64 flex-col gap-3">
            <h2 className="text-[28px] font-extrabold tracking-tight text-foreground">Hỏi nhanh</h2>
            <p className="text-[15px] leading-relaxed text-muted-foreground">
              Còn thắc mắc? Hỏi Heo Bỏ Ống ở góc phải — trả lời ngay, kể cả số dư của bạn.
            </p>
          </div>
          <div className="flex min-w-0 flex-[999] basis-[34rem] flex-col gap-2.5">
            {faqs.map((faq) => (
              <details
                key={faq.q}
                className="group rounded-2xl border border-border bg-background open:bg-surface-muted"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-[18px] py-4 text-base font-semibold text-foreground [&::-webkit-details-marker]:hidden">
                  {faq.q}
                  <span
                    aria-hidden="true"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-muted text-lg group-open:bg-surface"
                  >
                    <span className="group-open:hidden">+</span>
                    <span className="hidden group-open:inline">−</span>
                  </span>
                </summary>
                <p className="px-[18px] pb-[18px] text-[15px] leading-relaxed text-muted-foreground">
                  {faq.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 py-20 text-center sm:px-6">
        <h2 className="text-3xl font-bold text-foreground sm:text-4xl">
          Sẵn sàng nhận hoàn tiền cho lần mua sắm tiếp theo?
        </h2>
        <div className="mt-8">
          <LinkButton href="/register" size="lg">
            Tạo tài khoản miễn phí
          </LinkButton>
        </div>
      </section>
    </>
  );
}
