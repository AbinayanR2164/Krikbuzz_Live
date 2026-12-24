import { LogIn, LogOut, RefreshCw, Shield, User as UserIcon, WifiOff } from "lucide-react";
import type { SocketStatus, User } from "../types";

interface HeaderProps {
  status: SocketStatus;
  user: User | null;
  onOpenAuth: () => void;
  onLogout: () => void;
}

const STATUS_META: Record<SocketStatus, { label: string; text: string; bg: string; dot: string }> = {
  connecting: {
    label: "Connecting",
    text: "text-[#9BB0A5]",
    bg: "bg-[#18201D]",
    dot: "bg-[#9BB0A5] animate-live-dot",
  },
  live: {
    label: "Live",
    text: "text-[#19C37D]",
    bg: "bg-[#19C37D]/12",
    dot: "bg-[#19C37D] animate-live-dot",
  },
  reconnecting: {
    label: "Reconnecting",
    text: "text-[#F59E0B]",
    bg: "bg-[#F59E0B]/12",
    dot: "bg-[#F59E0B]",
  },
  synced: {
    label: "Synced",
    text: "text-[#38BDF8]",
    bg: "bg-[#38BDF8]/12",
    dot: "bg-[#38BDF8]",
  },
  offline: {
    label: "Offline",
    text: "text-[#F04438]",
    bg: "bg-[#F04438]/12",
    dot: "bg-[#F04438]",
  },
};

export function Header({ status, user, onOpenAuth, onLogout }: HeaderProps) {
  const meta = STATUS_META[status];

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--line-subtle)] bg-[#0B0F0E]/92 backdrop-blur-md">
      <div className="mx-auto flex h-15 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#19C37D] text-[#0B0F0E]"
              aria-hidden="true"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                <path d="M5 19L19 5" />
                <circle cx="17" cy="17" r="3" fill="currentColor" stroke="none" />
              </svg>
            </span>
            <span className="font-display text-2xl font-bold tracking-tight text-[#F2F7F4]">
              Krikbuzz <span className="text-[#19C37D]">Live</span>
            </span>
          </div>

          <span
            role="status"
            aria-live="polite"
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${meta.bg} ${meta.text}`}
          >
            {status === "reconnecting" ? (
              <RefreshCw className="h-3 w-3 animate-spin" aria-hidden="true" />
            ) : status === "offline" ? (
              <WifiOff className="h-3 w-3" aria-hidden="true" />
            ) : (
              <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
            )}
            {meta.label}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <div className="hidden items-center gap-2 rounded-full bg-[#18201D] px-3 py-1.5 text-xs text-[#F2F7F4] sm:flex">
                {user.role === "admin" ? (
                  <Shield className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
                ) : (
                  <UserIcon className="h-3.5 w-3.5 text-[#19C37D]" aria-hidden="true" />
                )}
                <span className="max-w-[120px] truncate font-semibold">{user.name}</span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#9BB0A5]">
                  {user.role}
                </span>
              </div>
              <button
                type="button"
                onClick={onLogout}
                aria-label="Log out"
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line-strong)] bg-[#121816] px-3 py-1.5 text-xs font-semibold text-[#F2F7F4] transition hover:bg-[#18201D]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Log out</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#19C37D] px-4 py-1.5 text-xs font-bold text-[#0B0F0E] transition hover:bg-[#22d68d]"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              Sign in
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
