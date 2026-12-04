import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { getChatResponder } from "@/lib/chatbot";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const bodySchema = z.object({ message: z.string().trim().min(1).max(1000) });

/** Web chat with "Heo Bỏ Ống". Works signed out (estimates, FAQ) and signed in (wallet, orders, links). */
export async function POST(request: Request) {
  const session = await auth();
  const key = session?.user?.id ? `chat:${session.user.id}` : `chat-ip:${getClientIp(request)}`;
  const limit = checkRateLimit(key, 30, 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Heo Bỏ Ống hơi mệt, bạn chờ vài giây rồi hỏi tiếp nhé." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Tin nhắn không hợp lệ" }, { status: 400 });
  }

  const result = await getChatResponder().respond(parsed.data.message, {
    userId: session?.user?.id,
    channel: "web",
  });
  return NextResponse.json(result);
}
