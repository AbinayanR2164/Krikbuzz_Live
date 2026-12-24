import { LogIn, LogOut, Radio, RefreshCw, Shield, User as UserIcon, WifiOff } from "lucide-react";
import type { SocketStatus, User } from "../types";

interface HeaderProps {
  status: SocketStatus;
  user: User | null;
  onOpenAuth: () => void;
  onLogout: () => void;
}

const STATUS_META: Record<SocketStatus, { label: string; classes: string; dot: string }> = {
  connecting: {
    label: "Connecting",
    classes: "border-slate-700 bg-slate-800/70 text-slate-300",
    dot: "bg-slate-400 animate-pulse",
  },
  live: {
    label: "Live",
    classes: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
    dot: "bg-emerald-400 animate-pulse",
  },
  reconnecting: {
    label: "Reconnecting",
    classes: "border-amber-500/40 bg-amber-500/15 text-amber-300",
    dot: "bg-amber-400 animate-ping",
  },
  synced: {
    label: "Synced",
    classes: "border-sky-500/40 bg-sky-500/15 text-sky-300",
    dot: "bg-sky-400",
  },
  offline: {
    label: "Offline",
    classes: "border-rose-500/40 bg-rose-500/15 text-rose-300",
    dot: "bg-rose-400",
  },
};

export function Header({ status, user, onOpenAuth, onLogout }: HeaderProps) {
  const meta = STATUS_META[status];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#090d16]/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 ring-1 ring-emerald-500/40">
            <Radio className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          </div>
          <div>
            <span className="text-base font-bold tracking-tight text-white">
              Krikbuzz <span className="text-emerald-400">Live</span>
            </span>
          </div>
          <span
            role="status"
            aria-live="polite"
            className={`ml-1 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase ${meta.classes}`}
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
              <div className="hidden items-center gap-1.5 rounded-full border border-slate-700/80 bg-slate-800/70 px-3 py-1 text-xs text-slate-200 sm:flex">
                {user.role === "admin" ? (
                  <Shield className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                ) : (
                  <UserIcon className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                )}
                <span className="max-w-[120px] truncate font-medium">{user.name}</span>
                <span className="rounded bg-slate-700 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-300">
                  {user.role}
                </span>
              </div>
              <button
                type="button"
                onClick={onLogout}
                aria-label="Log out"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-400"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-300"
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
