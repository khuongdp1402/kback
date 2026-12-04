import { z } from "zod";
import { getChatResponder } from "@/lib/chatbot";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { requireZaloUser, zaloJson, zaloPreflight } from "@/lib/zalo/http";

const bodySchema = z.object({ message: z.string().trim().min(1).max(1000) });

export function OPTIONS(request: Request) {
  return zaloPreflight(request);
}

/** "Heo Bỏ Ống" chat inside the Zalo Mini App — same engine as the web widget. */
export async function POST(request: Request) {
  const user = await requireZaloUser(request);
  const key = user ? `chat:${user.id}` : `chat-ip:${getClientIp(request)}`;
  const limit = checkRateLimit(key, 30, 60 * 1000);
  if (!limit.allowed) {
    return zaloJson(
      request,
      { error: "Heo Bỏ Ống hơi mệt, bạn chờ vài giây rồi hỏi tiếp nhé." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return zaloJson(request, { error: "Tin nhắn không hợp lệ" }, { status: 400 });
  }

  const result = await getChatResponder().respond(parsed.data.message, { userId: user?.id, channel: "zalo" });
  return zaloJson(request, result);
}
