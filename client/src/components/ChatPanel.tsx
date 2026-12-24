import { useEffect, useRef, useState } from "react";
import { Loader2, MessageSquare, Send, ShieldAlert } from "lucide-react";
import { ApiError, sendChatMessage } from "../lib/api";
import type { ChatMessage, User } from "../types";

interface ChatPanelProps {
  matchId: string;
  messages: ChatMessage[];
  user: User | null;
  token: string | null;
  onRequireAuth: () => void;
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
}

export function ChatPanel({ matchId, messages, user, token, onRequireAuth }: ChatPanelProps) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages.length]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !token) {
      onRequireAuth();
      return;
    }
    const trimmed = text.trim();
    if (!trimmed) return;

    setSending(true);
    setError(null);
    try {
      await sendChatMessage(matchId, trimmed, token);
      setText("");
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) {
        setError(`Moderated: ${err.message}`);
      } else if (err instanceof ApiError && err.status === 429) {
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : "Failed to send message");
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <section
      aria-label="Live fan chat"
      className="flex flex-col rounded-2xl border border-[#E3E8EC] bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="flex items-center justify-between gap-2 border-b border-[#E3E8EC] pb-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#111827]">
          <MessageSquare className="h-4 w-4 text-[#007A5A]" aria-hidden="true" />
          Fan Chat
        </div>
        <span className="text-[11px] font-medium text-[#6B7280]">5 msgs / 10s</span>
      </div>

      <div className="mt-3 h-56 space-y-2.5 overflow-y-auto pr-1">
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-center text-xs text-[#6B7280]">
            Quiet stands — start the conversation!
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = user?.id === msg.userId;
            return (
              <div key={msg.id} className="flex items-start gap-2.5">
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                    isMine
                      ? "bg-[#044A39] text-white"
                      : "bg-[#EEF1F4] text-[#4B5563]"
                  }`}
                  aria-hidden="true"
                >
                  {getInitials(msg.userName) || "F"}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <span className="font-bold text-[#111827]">{msg.userName}</span>
                    {msg.userRole === "admin" && (
                      <span className="rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#B45309]">
                        Admin
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 break-words text-xs leading-relaxed text-[#374151]">
                    {msg.text}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {error && (
        <div
          role="alert"
          className="mt-2.5 flex items-start gap-2 rounded-xl bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B] ring-1 ring-[#FECACA]"
        >
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#DC2626]" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSend} className="mt-3 flex gap-2">
        <input
          id="fan-chat-input"
          name="chatMessage"
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={300}
          placeholder={user ? "Say something to the crowd..." : "Sign in to chat..."}
          aria-label="Chat message"
          className="min-w-0 flex-1 rounded-full border border-[#CBD3DA] bg-[#F4F6F8] px-4 py-2 text-xs text-[#111827] placeholder-[#6B7280] focus:border-[#007A5A] focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          disabled={sending || (!text.trim() && Boolean(user))}
          aria-label="Send chat message"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#007A5A] text-white transition hover:bg-[#00664B] disabled:opacity-45"
        >
          {sending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </form>
    </section>
  );
}
