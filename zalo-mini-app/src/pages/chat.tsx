import { useEffect, useRef, useState, type FormEvent } from "react";
import { Page, useNavigate } from "zmp-ui";
import { api, ApiError, type ChatReply } from "../lib/api";
import { openTrackedLink } from "../lib/open-link";
import { EstimateCard } from "../components/estimate-card";
import { Mascot } from "../components/mascot";

type Message = { id: number; from: "bot" | "user"; reply: ChatReply };

const WELCOME: ChatReply = {
  text: "Chào bạn, mình là Heo Bỏ Ống 🐷 Dán link sản phẩm vào đây, mình báo ngay bạn được hoàn bao nhiêu tiền!",
};
const DEFAULT_CHIPS = ["Hoàn bao nhiêu %?", "Bao lâu tiền về?", "Số dư của tôi", "Cách dùng KBack"];

/** Web-only paths the chatbot may link to, mapped to Mini App routes. */
const IN_APP_ROUTES: Record<string, string> = { "/wallet": "/wallet", "/transactions": "/wallet", "/dashboard": "/" };

let nextId = 1;

export default function ChatPage() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([{ id: nextId++, from: "bot", reply: WELCOME }]);
  const [chips, setChips] = useState<string[]>(DEFAULT_CHIPS);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || sending) return;
    setInput("");
    setSending(true);
    setMessages((m) => [...m, { id: nextId++, from: "user", reply: { text: message } }]);
    try {
      const result = await api.chat(message);
      setMessages((m) => [...m, ...result.replies.map((reply) => ({ id: nextId++, from: "bot" as const, reply }))]);
      setChips(result.quickReplies.length > 0 ? result.quickReplies : DEFAULT_CHIPS);
    } catch (err) {
      const text = err instanceof ApiError ? err.message : "Heo Bỏ Ống đang bận, bạn thử lại sau nhé.";
      setMessages((m) => [...m, { id: nextId++, from: "bot", reply: { text } }]);
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void send(input);
  }

  function openLink(url: string) {
    if (/^https?:\/\//i.test(url)) {
      void openTrackedLink(url);
      return;
    }
    const route = IN_APP_ROUTES[url.split("?")[0]];
    if (route) navigate(route);
  }

  return (
    <Page className="kb-chat" hideScrollbar>
      <div ref={logRef} className="kb-chat-log">
        {messages.map((m) =>
          m.from === "user" ? (
            <div key={m.id} className="kb-msg kb-msg-user">
              {m.reply.text}
            </div>
          ) : (
            <div key={m.id} className="kb-msg-row">
              <Mascot size={28} withCoin={false} title="" />
              <div className="kb-msg kb-msg-bot">
                {m.reply.text}
                {m.reply.estimate && (
                  <div className="kb-mt8">
                    <EstimateCard estimate={m.reply.estimate} />
                  </div>
                )}
                {m.reply.link && (IN_APP_ROUTES[m.reply.link.url.split("?")[0]] || /^https?:/i.test(m.reply.link.url)) && (
                  <div>
                    <button type="button" className="kb-msg-link" onClick={() => openLink(m.reply.link!.url)}>
                      {m.reply.link.label} →
                    </button>
                  </div>
                )}
              </div>
            </div>
          ),
        )}
        {sending && (
          <div className="kb-msg-row">
            <Mascot size={28} withCoin={false} title="" />
            <div className="kb-msg kb-msg-bot kb-muted">Heo Bỏ Ống đang trả lời…</div>
          </div>
        )}
      </div>

      <div className="kb-chips">
        {chips.map((c) => (
          <button key={c} type="button" className="kb-chip" onClick={() => void send(c)} disabled={sending}>
            {c}
          </button>
        ))}
      </div>

      <form className="kb-chat-input" onSubmit={handleSubmit}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Hỏi Heo Bỏ Ống hoặc dán link…"
          maxLength={1000}
          enterKeyHint="send"
        />
        <button type="submit" className="kb-send" disabled={sending || !input.trim()}>
          Gửi
        </button>
      </form>
    </Page>
  );
}
