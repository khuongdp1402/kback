import type { CashbackEstimate } from "@/lib/cashback-rate";

export interface ChatReply {
  text: string;
  /** Primary action button under the bubble (e.g. "Mua ngay", "Đăng ký"). */
  link?: { url: string; label: string };
  /** Rendered as a cashback estimate card. */
  estimate?: CashbackEstimate;
}

export interface ChatResult {
  replies: ChatReply[];
  /** Suggested next questions shown as tappable chips. */
  quickReplies: string[];
}

export interface ChatContext {
  /** Signed-in KBack user, if any — unlocks wallet/order answers and real link creation. */
  userId?: string;
  channel: "web" | "zalo";
}

/**
 * Anything that can answer a chat message. Today: the rule-based responder (lib/chatbot/rules.ts).
 * Later: an AI responder (e.g. Claude with tools that call the same helpers — estimate, create
 * link, wallet, orders) can implement this same interface and be swapped in via
 * lib/chatbot/index.ts without touching the API routes or the chat UI.
 */
export interface ChatResponder {
  readonly name: string;
  respond(message: string, ctx: ChatContext): Promise<ChatResult>;
}
