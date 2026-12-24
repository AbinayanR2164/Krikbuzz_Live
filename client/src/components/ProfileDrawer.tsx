import { useEffect } from "react";
import {
  LogIn,
  LogOut,
  MessageSquare,
  PlayCircle,
  Radio,
  Shield,
  Sparkles,
  Trophy,
  User as UserIcon,
  X,
} from "lucide-react";
import type { User } from "../types";
import type { AppTab } from "./BottomNav";

interface ProfileDrawerProps {
  open: boolean;
  user: User | null;
  onClose: () => void;
  onNavigate: (tab: AppTab) => void;
  onOpenAuth: () => void;
  onLogout: () => void;
  onReplayIntro: () => void;
}

export function ProfileDrawer({
  open,
  user,
  onClose,
  onNavigate,
  onOpenAuth,
  onLogout,
  onReplayIntro,
}: ProfileDrawerProps) {
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const navItems: { label: string; icon: typeof Radio; onClick: () => void; color: string }[] = [
    {
      label: "Live Match Centre",
      icon: Radio,
      color: "text-[#DC2626]",
      onClick: () => {
        onNavigate("live");
        onClose();
      },
    },
    {
      label: "Predictions & Leaderboard",
      icon: Trophy,
      color: "text-[#D97706]",
      onClick: () => {
        onNavigate("predict");
        onClose();
      },
    },
    {
      label: "Fan Chat",
      icon: MessageSquare,
      color: "text-[#007A5A]",
      onClick: () => {
        onNavigate("chat");
        onClose();
      },
    },
    {
      label: "Ask the Match (AI)",
      icon: Sparkles,
      color: "text-[#1D4ED8]",
      onClick: () => {
        onNavigate("ask");
        onClose();
      },
    },
    {
      label: "Replay Opening Animation",
      icon: PlayCircle,
      color: "text-[#044A39]",
      onClick: () => {
        onClose();
        onReplayIntro();
      },
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-start bg-[#111827]/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="User profile and navigation menu"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-[290px] max-w-[85vw] flex-col bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Profile Banner */}
        <div className="relative bg-[#044A39] px-5 pb-5 pt-6 text-white">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="absolute right-3.5 top-3.5 rounded-full bg-white/12 p-1.5 text-white transition hover:bg-white/25"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-[#A7F3D0] bg-white/15 text-white">
              {user?.role === "admin" ? (
                <Shield className="h-5 w-5 text-[#FDE68A]" aria-hidden="true" />
              ) : (
                <UserIcon className="h-5 w-5 text-[#A7F3D0]" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">
                {user ? user.name : "Guest Fan"}
              </p>
              <p className="truncate text-xs text-white/75">
                {user ? user.email : "Sign in to predict & chat"}
              </p>
              {user && (
                <span className="mt-1 inline-block rounded bg-white/18 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#A7F3D0]">
                  {user.role}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Navigation Options */}
        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-[#111827] transition hover:bg-[#F4F6F8]"
              >
                <Icon className={`h-4 w-4 shrink-0 ${item.color}`} aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Footer Auth Action */}
        <div className="border-t border-[#E3E8EC] p-4">
          {user ? (
            <button
              type="button"
              onClick={() => {
                onLogout();
                onClose();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-[#E3E8EC] bg-[#F4F6F8] py-2.5 text-xs font-bold text-[#111827] transition hover:bg-[#FEF2F2] hover:text-[#DC2626]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Log out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAuth();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#007A5A] py-2.5 text-xs font-bold text-white transition hover:bg-[#00664B]"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              Sign in / Create account
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
