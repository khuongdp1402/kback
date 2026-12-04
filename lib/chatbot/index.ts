import { RuleBasedResponder } from "./rules";
import type { ChatResponder } from "./types";

export type { ChatResult, ChatReply, ChatContext, ChatResponder } from "./types";

let cached: ChatResponder | null = null;

/**
 * Picks the chatbot engine. Only "rules" exists today. To add AI later: implement ChatResponder
 * (e.g. lib/chatbot/ai.ts using Claude with tools wrapping estimateForUrl /
 * createAffiliateLinkForUser / getWalletSummary), then select it here with
 * CHATBOT_PROVIDER=ai — keep RuleBasedResponder as the fallback when the AI call fails.
 */
export function getChatResponder(): ChatResponder {
  if (!cached) cached = new RuleBasedResponder();
  return cached;
}

export const CHAT_WELCOME = {
  replies: [
    {
      text: "Chào bạn, mình là Heo Bỏ Ống 🐷 Dán link sản phẩm vào đây, mình báo ngay bạn được hoàn bao nhiêu tiền!",
    },
  ],
  quickReplies: ["Hoàn bao nhiêu %?", "Bao lâu tiền về?", "Số dư của tôi", "Cách dùng KBack"],
};
