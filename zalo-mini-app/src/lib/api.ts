import { authorize, getAccessToken } from "zmp-sdk/apis";

const API_BASE = (import.meta.env.VITE_KBACK_API_URL || "https://kback.store").replace(/\/+$/, "");

/** Mirrors lib/cashback-rate.ts CashbackEstimate on the backend. */
export interface CashbackEstimate {
  shopName: string;
  shopInitial: string;
  network: string;
  userRate: number;
  topTierRate: number;
  tierLabel: string;
  settlement: string;
  examples: { orderAmount: number; cashback: number }[];
}

export interface SessionUser {
  id: string;
  name: string;
  avatarUrl: string | null;
  bankName?: string | null;
  bankAccountNumber?: string | null;
  bankAccountName?: string | null;
}

export interface MeResponse {
  user: SessionUser;
  wallet: { confirmedBalance: number; pendingBalance: number; paidOut: number; availableBalance: number };
  minPayoutAmount: number;
  membership: {
    label: string;
    sharePercent: number;
    totalSpend: number;
    nextLabel: string | null;
    amountToNextTier: number;
  };
  transactions: {
    id: string;
    shopName: string;
    shopInitial: string;
    orderAmount: number;
    cashbackAmount: number;
    status: string;
    statusLabel: string;
    createdAt: string;
  }[];
  payouts: { id: string; amount: number; bankName: string; status: string; statusLabel: string; createdAt: string }[];
}

/** Mirrors lib/deals.ts DealItem on the backend. */
export interface DealItem {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  note: string;
  shopName: string;
  rateFrom: number;
  settlement: string;
  publishedAt: string;
  shareUrl: string;
}

export type StatsPeriod = "day" | "week" | "month" | "year" | "all";

/** Mirrors GET /api/zalo/stats (CommissionStats & { recent }, dates as ISO strings). */
export interface StatsResponse {
  period: StatsPeriod;
  from: string;
  to: string;
  total: number;
  confirmed: number;
  pending: number;
  cancelled: number;
  orderCount: number;
  changePct: number | null;
  buckets: { label: string; confirmed: number; pending: number }[];
  byShop: { shopId: string; name: string; amount: number }[];
  recent: {
    id: string;
    shopName: string;
    orderAmount: number;
    cashbackAmount: number;
    status: string;
    createdAt: string;
  }[];
}

export interface NotificationItem {
  id: string;
  kind: string;
  title: string;
  body: string;
  url: string | null;
  readAt: string | null;
  createdAt: string;
}

/** Mirrors lib/chatbot/types.ts on the backend. */
export interface ChatReply {
  text: string;
  link?: { url: string; label: string };
  estimate?: CashbackEstimate;
}

export interface ChatResult {
  replies: ChatReply[];
  quickReplies: string[];
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

let sessionToken: string | null = null;

async function request<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: init?.method ?? "GET",
      headers,
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch {
    throw new ApiError("Không kết nối được máy chủ KBack. Kiểm tra mạng và thử lại.", 0);
  }

  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new ApiError(data.error ?? "Có lỗi xảy ra, vui lòng thử lại.", res.status);
  }
  return data;
}

/**
 * Signs the Zalo user into KBack. No form: Zalo already knows who they are.
 * 1. Ask (once, non-blocking) for scope.userInfo so we can show their Zalo name/avatar —
 *    declining is fine, the account still works with just the Zalo id.
 * 2. getAccessToken() → backend verifies it with Zalo Graph API → returns our bearer token.
 */
export async function signInWithZalo(): Promise<SessionUser> {
  let accessToken: string | undefined;
  try {
    await authorize({ scopes: ["scope.userInfo"] }).catch(() => undefined);
    accessToken = await getAccessToken();
  } catch {
    accessToken = undefined;
  }

  // Running in a normal browser during development (no Zalo container).
  if (!accessToken) {
    accessToken = import.meta.env.VITE_ZALO_DEV_MOCK_TOKEN || undefined;
  }
  if (!accessToken) {
    throw new ApiError("Không lấy được thông tin Zalo. Vui lòng mở KBack từ ứng dụng Zalo.", 401);
  }

  const data = await request<{ token: string; user: SessionUser }>("/api/zalo/auth", {
    method: "POST",
    body: { accessToken },
  });
  sessionToken = data.token;
  return data.user;
}

export const api = {
  estimate: (url: string) =>
    request<{ estimate: CashbackEstimate }>("/api/zalo/estimate", { method: "POST", body: { url } }),
  createLink: (url: string) =>
    request<{ trackedUrl: string; shop: { name: string }; estimate: CashbackEstimate }>(
      "/api/zalo/paste-link",
      { method: "POST", body: { url } },
    ),
  stats: (period: StatsPeriod) => request<StatsResponse>(`/api/zalo/stats?period=${period}`),
  me: () => request<MeResponse>("/api/zalo/me"),
  payout: (body: { amount: number; bankName: string; bankAccountNumber: string; bankAccountName: string }) =>
    request<{ payoutRequest: { id: string; status: string } }>("/api/zalo/payout", { method: "POST", body }),
  chat: (message: string) => request<ChatResult>("/api/zalo/chat", { method: "POST", body: { message } }),
  deals: (cursor?: string) =>
    request<{ items: DealItem[]; nextCursor?: string }>(
      `/api/zalo/deals${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""}`,
    ),
  dealLink: (dealId: string) =>
    request<{ trackedUrl: string; estimate: CashbackEstimate }>(
      `/api/zalo/deals/${encodeURIComponent(dealId)}/link`,
      { method: "POST" },
    ),
  notifications: () =>
    request<{ items: NotificationItem[]; unread: number; zaloNotifyEnabled: boolean }>("/api/zalo/notifications"),
  readAllNotifications: () => request<{ ok: true }>("/api/zalo/notifications", { method: "POST", body: { action: "read_all" } }),
  setNotifyOptIn: (allowed: boolean) =>
    request<{ ok: true }>("/api/zalo/notifications", { method: "POST", body: { action: "opt_in", allowed } }),
};

export function formatVnd(n: number) {
  return `${Math.round(n).toLocaleString("vi-VN")}₫`;
}

/** First letter of a shop name for letter tiles; falls back to "K". */
export function initialOf(name: string | null | undefined): string {
  const c = name?.trim().charAt(0);
  return c ? c.toUpperCase() : "K";
}
