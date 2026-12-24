import { LogIn, LogOut, Menu, RefreshCw, Shield, User as UserIcon, WifiOff } from "lucide-react";
import type { SocketStatus, User } from "../types";

interface HeaderProps {
  status: SocketStatus;
  user: User | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  onOpenMenu: () => void;
}

const STATUS_META: Record<SocketStatus, { label: string; text: string; bg: string; dot: string }> = {
  connecting: {
    label: "Connecting",
    text: "text-white/85",
    bg: "bg-white/12",
    dot: "bg-white/80 animate-live-dot",
  },
  live: {
    label: "Live",
    text: "text-white",
    bg: "bg-[#DC2626]",
    dot: "bg-white animate-live-dot",
  },
  reconnecting: {
    label: "Reconnecting",
    text: "text-[#FEF3C7]",
    bg: "bg-[#B45309]",
    dot: "bg-[#FEF3C7]",
  },
  synced: {
    label: "Synced",
    text: "text-[#DBEAFE]",
    bg: "bg-[#1D4ED8]",
    dot: "bg-[#DBEAFE]",
  },
  offline: {
    label: "Offline",
    text: "text-white",
    bg: "bg-[#374151]",
    dot: "bg-[#FCA5A5]",
  },
};

export function Header({ status, user, onOpenAuth, onLogout, onOpenMenu }: HeaderProps) {
  const meta = STATUS_META[status];

  return (
    <header className="sticky top-0 z-30 bg-[#044A39] text-white shadow-sm">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open profile and navigation menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white transition hover:bg-white/20"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-2">
            <span
              className="flex h-7 w-7 items-center justify-center rounded-md bg-white text-[#044A39]"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
              >
                <path d="M5 19L19 5" />
                <circle cx="17" cy="17" r="3" fill="#DC2626" stroke="none" />
              </svg>
            </span>
            <span className="font-display text-2xl font-bold tracking-tight text-white">
              Krikbuzz <span className="font-semibold text-[#A7F3D0]">Live</span>
            </span>
          </div>

          <span
            role="status"
            aria-live="polite"
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${meta.bg} ${meta.text}`}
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
              <div className="hidden items-center gap-2 rounded-full bg-white/12 px-3 py-1.5 text-xs text-white sm:flex">
                {user.role === "admin" ? (
                  <Shield className="h-3.5 w-3.5 text-[#FDE68A]" aria-hidden="true" />
                ) : (
                  <UserIcon className="h-3.5 w-3.5 text-[#A7F3D0]" aria-hidden="true" />
                )}
                <span className="max-w-[120px] truncate font-semibold">{user.name}</span>
                <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white/90">
                  {user.role}
                </span>
              </div>
              <button
                type="button"
                onClick={onLogout}
                aria-label="Log out"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Log out</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-bold text-[#044A39] transition hover:bg-[#ECFDF5]"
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
