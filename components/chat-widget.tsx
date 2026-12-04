"use client";

import { Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Icon } from "@/components/icons";
import { Mascot } from "@/components/mascot";
import { EstimateSummary } from "@/components/paste-link-form";
import type { CashbackEstimate } from "@/lib/cashback-rate";

interface Reply {
  text: string;
  link?: { url: string; label: string };
  estimate?: CashbackEstimate;
}

interface Message {
  id: number;
  from: "bot" | "user";
  reply: Reply;
}

const WELCOME: Reply = {
  text: "Chào bạn, mình là Heo Bỏ Ống 🐷 Dán link sản phẩm vào đây, mình báo ngay bạn được hoàn bao nhiêu tiền!",
};
const SEEN_KEY = "kback-chat-seen";
const TEASER_KEY = "kback-chat-teaser";
const TEASER_MS = 6000;
const WELCOME_CHIPS = ["Hoàn bao nhiêu %?", "Bao lâu tiền về?", "Số dư của tôi", "Cách dùng KBack"];

let nextId = 1;

function markSeen() {
  try {
    localStorage.setItem(SEEN_KEY, "1");
  } catch {
    /* storage unavailable */
  }
}

/**
 * Floating "Heo Bỏ Ống" chat. `aboveBottomNav` lifts the button on mobile dashboard pages so it
 * doesn't cover the bottom tab bar. Inside the in-app WebView (`?app=1`) the widget is hidden
 * (the app has its own chat tab) unless `?chat=1` is also present, which opens the panel directly.
 */
export function ChatWidget({ aboveBottomNav = false }: { aboveBottomNav?: boolean }) {
  return (
    <Suspense fallback={null}>
      <ChatWidgetGate aboveBottomNav={aboveBottomNav} />
    </Suspense>
  );
}

const noopSubscribe = () => () => {};

/** App mode sticks for the session: internal navigation drops `?app=1` from the URL. */
function readAppMode(urlApp: boolean): boolean {
  try {
    if (urlApp) sessionStorage.setItem("kback-app", "1");
    return urlApp || sessionStorage.getItem("kback-app") === "1";
  } catch {
    return urlApp;
  }
}

function ChatWidgetGate({ aboveBottomNav }: { aboveBottomNav: boolean }) {
  const params = useSearchParams();
  // false on the server and first client render (no hydration mismatch, no flash), true after mount.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  if (!mounted) return null;
  const inApp = readAppMode(params.get("app") === "1");
  const chatOnly = params.get("chat") === "1";
  if (inApp && !chatOnly) return null;
  return (
    <ChatPanel
      key={inApp && chatOnly ? "open" : "closed"}
      aboveBottomNav={aboveBottomNav}
      startOpen={inApp && chatOnly}
    />
  );
}

function ChatPanel({ aboveBottomNav, startOpen }: { aboveBottomNav: boolean; startOpen: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const [unseen, setUnseen] = useState(false);
  const [teaser, setTeaser] = useState(false);
  const [messages, setMessages] = useState<Message[]>([{ id: 0, from: "bot", reply: WELCOME }]);
  const [chips, setChips] = useState<string[]>(WELCOME_CHIPS);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  // Storage is read after mount (SSR-safe) and always guarded: it can throw in private mode.
  // State is set from timers (not synchronously in the effect body).
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    try {
      if (startOpen) localStorage.setItem(SEEN_KEY, "1");
      else if (!localStorage.getItem(SEEN_KEY)) timers.push(setTimeout(() => setUnseen(true), 0));
      if (!startOpen && !sessionStorage.getItem(TEASER_KEY)) {
        sessionStorage.setItem(TEASER_KEY, "1");
        timers.push(setTimeout(() => setTeaser(true), 0));
        timers.push(setTimeout(() => setTeaser(false), TEASER_MS));
      }
    } catch {
      /* storage unavailable: skip dot and teaser */
    }
    return () => timers.forEach(clearTimeout);
  }, [startOpen]);

  function openPanel() {
    setOpen(true);
    setTeaser(false);
    setUnseen(false);
    markSeen();
  }

  async function send(text: string) {
    const message = text.trim();
    if (!message || sending) return;
    setInput("");
    setChips([]);
    setMessages((m) => [...m, { id: nextId++, from: "user", reply: { text: message } }]);
    setSending(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const data = await res.json().catch(() => ({}));
      const replies: Reply[] = res.ok ? data.replies ?? [] : [{ text: data.error ?? "Heo Bỏ Ống đang bận, thử lại sau nhé." }];
      setMessages((m) => [...m, ...replies.map((reply) => ({ id: nextId++, from: "bot" as const, reply }))]);
      setChips(res.ok ? data.quickReplies ?? [] : WELCOME_CHIPS);
    } catch {
      setMessages((m) => [...m, { id: nextId++, from: "bot", reply: { text: "Mất kết nối rồi, bạn thử lại nhé." } }]);
    } finally {
      setSending(false);
    }
  }

  const buttonPosition = aboveBottomNav ? "bottom-20 md:bottom-6" : "bottom-5 md:bottom-6";

  return (
    <>
      {!open && (
        <div className={`fixed right-4 z-50 flex items-end gap-3 md:right-6 ${buttonPosition}`}>
          {teaser && (
            <div className="relative rounded-[18px_18px_4px_18px] border border-border bg-surface py-3 pl-4 pr-9 text-sm font-semibold text-foreground shadow-lg">
              Chat ngay với Heo Bỏ Ống
              <button
                type="button"
                onClick={() => setTeaser(false)}
                aria-label="Đóng"
                className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full text-base leading-none text-muted-foreground hover:bg-surface-muted"
              >
                ×
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={openPanel}
            className="bg-brand-gradient relative flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-full text-on-brand shadow-[0_12px_28px_rgba(200,150,90,0.45)] transition-transform hover:scale-105"
            aria-label="Mở chat với Heo Bỏ Ống"
          >
            <Icon name="chat" className="h-7 w-7" />
            {unseen && (
              <span
                aria-hidden="true"
                className="absolute right-0.5 top-0.5 h-3.5 w-3.5 rounded-full border-2 border-background bg-danger"
              />
            )}
          </button>
        </div>
      )}

      {open && (
        <div
          className="fixed inset-x-0 bottom-0 z-50 flex h-[85dvh] flex-col overflow-hidden rounded-t-3xl border border-border bg-background shadow-2xl md:inset-x-auto md:right-6 md:bottom-6 md:h-[600px] md:w-[380px] md:rounded-3xl"
          role="dialog"
          aria-label="Chat với Heo Bỏ Ống"
        >
          <div className="flex items-center gap-3 bg-brand px-4 py-3 text-on-brand">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white">
              <Mascot className="h-9 w-9" title="" />
            </span>
            <div className="flex-1">
              <p className="font-semibold leading-tight">Heo Bỏ Ống</p>
              <p className="text-xs text-on-brand/80">Trả lời ngay · tự động</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex h-9 w-9 items-center justify-center rounded-full text-xl hover:bg-white/15"
              aria-label="Đóng chat"
            >
              ×
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((m) =>
              m.from === "user" ? (
                <div key={m.id} className="flex justify-end">
                  <p className="max-w-[80%] break-words rounded-2xl rounded-br-md bg-brand px-3.5 py-2 text-sm text-on-brand">
                    {m.reply.text}
                  </p>
                </div>
              ) : (
                <div key={m.id} className="flex items-end gap-2">
                  <Mascot className="h-7 w-7 shrink-0" withCoin={false} title="" />
                  <div className="max-w-[85%] space-y-2 rounded-2xl rounded-bl-md bg-surface px-3.5 py-2.5 text-sm text-foreground ring-1 ring-border">
                    <p className="whitespace-pre-line">{m.reply.text}</p>
                    {m.reply.estimate && <EstimateSummary estimate={m.reply.estimate} />}
                    {m.reply.link && <ReplyLink link={m.reply.link} />}
                  </div>
                </div>
              ),
            )}
            {sending && (
              <div className="flex items-end gap-2">
                <Mascot className="h-7 w-7 shrink-0" withCoin={false} title="" />
                <p className="rounded-2xl rounded-bl-md bg-surface px-3.5 py-2 text-sm text-muted-foreground ring-1 ring-border">
                  Heo Bỏ Ống đang gõ…
                </p>
              </div>
            )}
          </div>

          {chips.length > 0 && (
            <div className="flex gap-2 overflow-x-auto px-4 pb-2">
              {chips.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => void send(c)}
                  className="shrink-0 rounded-full border border-brand/30 bg-brand-light px-3 py-1.5 text-xs font-medium text-brand-dark hover:bg-brand/15"
                >
                  {c}
                </button>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send(input);
            }}
            className="flex gap-2 border-t border-border bg-surface p-3"
          >
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Dán link hoặc hỏi Heo Bỏ Ống…"
              className="min-w-0 flex-1 rounded-full border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
              maxLength={1000}
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="rounded-full bg-brand px-4 text-sm font-semibold text-on-brand disabled:opacity-50"
            >
              Gửi
            </button>
          </form>
        </div>
      )}
    </>
  );
}

function ReplyLink({ link }: { link: { url: string; label: string } }) {
  const className =
    "inline-flex h-9 items-center justify-center rounded-full bg-brand px-4 text-xs font-semibold text-on-brand hover:bg-brand-dark";
  if (link.url.startsWith("/") && !link.url.startsWith("/demo-checkout")) {
    return (
      <Link href={link.url} className={className}>
        {link.label}
      </Link>
    );
  }
  return (
    <a href={link.url} target="_blank" rel="noopener noreferrer" className={className}>
      {link.label}
    </a>
  );
}
