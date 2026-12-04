import { useLocation, useNavigate } from "react-router-dom";

/** Floating chat button (replaces the old chat tab). Hidden on the chat page itself. */
export function ChatFab() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  if (pathname === "/chat") return null;
  return (
    <button type="button" className="kb-fab" aria-label="Chat với Heo Bỏ Ống" onClick={() => navigate("/chat")}>
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z" />
        <path d="M8.5 12h.01M12 12h.01M15.5 12h.01" strokeWidth="2.6" />
      </svg>
      <span className="kb-fab-dot" />
    </button>
  );
}
