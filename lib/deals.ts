import { prisma } from "@/lib/prisma";
import { getAppPublicUrl } from "@/lib/telegram";
import { publicRateRange } from "@/lib/cashback-rate";
import { settlementText } from "@/lib/legal";

/**
 * Public "Deal hot" item. Deliberately excludes the merchant URL and the admin's
 * affiliateDeepLink: buying always goes through a fresh link created for the viewer
 * (/deals/[id]/go on web, POST /api/zalo/deals/[id]/link in the Mini App), so each buyer earns
 * their own cashback and nobody is rewarded for other people's purchases.
 */
export interface DealItem {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  note: string;
  shopName: string;
  shopEmoji: string;
  /** % the viewer gets at the new-member tier. */
  rateFrom: number;
  rateUpTo: number;
  /** e.g. "Đối soát 75–105 ngày" (per shop). */
  settlement: string;
  publishedAt: string;
  shareUrl: string;
}

function absolute(url: string): string {
  return /^https?:\/\//i.test(url) ? url : `${getAppPublicUrl()}${url.startsWith("/") ? "" : "/"}${url}`;
}

type DealRow = Awaited<ReturnType<typeof findDealRows>>[number];

function findDealRows(where: { id?: string }, take: number, cursor?: string) {
  return prisma.product.findMany({
    where: { ...where, feedPublishedAt: { not: null } },
    include: { shop: { select: {
          name: true,
          logoEmoji: true,
          cashbackRate: true,
          network: true,
          settlementDaysMin: true,
          settlementDaysMax: true,
        }, } },
    orderBy: [{ feedPublishedAt: "desc" }, { id: "desc" }],
    take,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  });
}

function toDeal(p: DealRow): DealItem {
  const range = publicRateRange(p.shop.cashbackRate);
  return {
    id: p.id,
    name: p.name,
    description: p.description,
    imageUrl: absolute(p.imageUrl),
    note: p.feedNote,
    shopName: p.shop.name,
    shopEmoji: p.shop.name.charAt(0).toUpperCase(),
    rateFrom: range.from,
    rateUpTo: range.upTo,
    settlement: settlementText(p.shop),
    publishedAt: (p.feedPublishedAt ?? p.createdAt).toISOString(),
    shareUrl: `${getAppPublicUrl()}/deals/${p.id}`,
  };
}

export async function listDeals(opts: { limit?: number; cursor?: string } = {}) {
  const limit = Math.min(Math.max(opts.limit ?? 20, 1), 50);
  const rows = await findDealRows({}, limit + 1, opts.cursor);
  const hasMore = rows.length > limit;
  const items = rows.slice(0, limit).map(toDeal);
  return { items, nextCursor: hasMore ? items[items.length - 1]?.id : undefined };
}

export async function getDeal(id: string): Promise<DealItem | null> {
  const [row] = await findDealRows({ id }, 1);
  return row ? toDeal(row) : null;
}

/** Merchant URL of a published deal — server-side only, used to build the viewer's own link. */
export async function getDealSourceUrl(id: string): Promise<string | null> {
  const p = await prisma.product.findFirst({
    where: { id, feedPublishedAt: { not: null } },
    select: { sourceUrl: true },
  });
  return p?.sourceUrl ?? null;
}
