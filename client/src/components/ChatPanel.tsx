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
      className="flex flex-col rounded-2xl border border-[var(--line-subtle)] bg-[#121816] p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-2 border-b border-[var(--line-subtle)] pb-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#F2F7F4]">
          <MessageSquare className="h-4 w-4 text-[#19C37D]" aria-hidden="true" />
          Fan Chat
        </div>
        <span className="text-[11px] text-[#6C8076]">5 msgs / 10s</span>
      </div>

      <div className="mt-3 h-56 space-y-2.5 overflow-y-auto pr-1">
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-center text-xs text-[#6C8076]">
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
                      ? "bg-[#19C37D] text-[#0B0F0E]"
                      : "bg-[#18201D] text-[#9BB0A5]"
                  }`}
                  aria-hidden="true"
                >
                  {getInitials(msg.userName) || "F"}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <span className="font-bold text-[#F2F7F4]">{msg.userName}</span>
                    {msg.userRole === "admin" && (
                      <span className="rounded bg-[#F59E0B]/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#F59E0B]">
                        Admin
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 break-words text-xs leading-relaxed text-[#CBD7D0]">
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
          className="mt-2.5 flex items-start gap-2 rounded-xl bg-[#F04438]/12 px-3 py-2 text-xs text-[#FCA5A5]"
        >
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F04438]" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSend} className="mt-3 flex gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={300}
          placeholder={user ? "Say something to the crowd..." : "Sign in to chat..."}
          aria-label="Chat message"
          className="min-w-0 flex-1 rounded-full border border-[var(--line-subtle)] bg-[#18201D] px-4 py-2 text-xs text-[#F2F7F4] placeholder-[#6C8076] focus:border-[#19C37D] focus:outline-none"
        />
        <button
          type="submit"
          disabled={sending || (!text.trim() && Boolean(user))}
          aria-label="Send chat message"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#19C37D] text-[#0B0F0E] transition hover:bg-[#22d68d] disabled:opacity-45"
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
