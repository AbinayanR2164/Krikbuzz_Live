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

export function ChatPanel({
  matchId,
  messages,
  user,
  token,
  onRequireAuth,
}: ChatPanelProps) {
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
        setError(`Blocked by moderator: ${err.message}`);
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
      className="flex flex-col rounded-2xl border border-slate-800/90 bg-[#0f1624]/90 p-4 shadow-lg"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <MessageSquare className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          Live Fan Chat
        </div>
        <span className="text-[10px] font-medium text-slate-500">5 msgs / 10s · AI moderated</span>
      </div>

      <div className="mt-3 h-56 space-y-2 overflow-y-auto rounded-xl border border-slate-800/80 bg-slate-950/50 p-3">
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-center text-xs text-slate-500">
            No messages yet — kick off the banter!
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = user?.id === msg.userId;
            return (
              <div
                key={msg.id}
                className={`rounded-lg px-2.5 py-1.5 text-xs ${
                  isMine
                    ? "ml-6 border border-emerald-500/25 bg-emerald-500/10"
                    : "mr-6 border border-slate-800 bg-slate-900/90"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-300">
                    {msg.userName}
                    {msg.userRole === "admin" && (
                      <span className="ml-1 rounded bg-amber-400/20 px-1 py-0.2 text-[9px] font-bold uppercase text-amber-300">
                        Admin
                      </span>
                    )}
                  </span>
                </div>
                <p className="mt-0.5 break-words text-slate-200">{msg.text}</p>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {error && (
        <div
          role="alert"
          className="mt-2.5 flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-2 text-xs text-rose-200"
        >
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSend} className="mt-2.5 flex gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={300}
          placeholder={user ? "Cheer for your team..." : "Sign in to chat..."}
          aria-label="Chat message"
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        />
        <button
          type="submit"
          disabled={sending || (!text.trim() && Boolean(user))}
          aria-label="Send chat message"
          className="inline-flex items-center justify-center rounded-lg bg-emerald-500 px-3 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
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
