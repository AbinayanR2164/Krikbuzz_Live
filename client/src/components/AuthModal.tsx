import { useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import { login, signup } from "../lib/api";
import type { User } from "../types";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (token: string, user: User) => void;
}

export function AuthModal({ open, onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res =
        mode === "signup"
          ? await signup({ name: name.trim(), email: email.trim(), password })
          : await login({ email: email.trim(), password });
      onSuccess(res.token, res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(role: "fan" | "admin") {
    setMode("login");
    setError(null);
    if (role === "admin") {
      setEmail("admin@krikbuzz.live");
      setPassword("Admin@1234");
    } else {
      setEmail("fan@krikbuzz.live");
      setPassword("Fan@1234");
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#111827]/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md rounded-t-2xl border border-[#E3E8EC] bg-white p-6 shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between">
          <h2 id="auth-modal-title" className="font-display text-2xl font-bold text-[#111827]">
            {mode === "login" ? "Sign in" : "Create account"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="rounded-full p-1.5 text-[#6B7280] transition hover:bg-[#F4F6F8] hover:text-[#111827]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 rounded-full bg-[#F4F6F8] p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`rounded-full py-1.5 transition ${
              mode === "login" ? "bg-[#044A39] text-white" : "text-[#4B5563] hover:text-[#111827]"
            }`}
          >
            Log in
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setError(null);
            }}
            className={`rounded-full py-1.5 transition ${
              mode === "signup" ? "bg-[#044A39] text-white" : "text-[#4B5563] hover:text-[#111827]"
            }`}
          >
            Sign up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {mode === "signup" && (
            <div>
              <label htmlFor="auth-name" className="mb-1 block text-xs font-semibold text-[#374151]">
                Full name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Virat Fan"
                className="w-full rounded-xl border border-[#CBD3DA] bg-[#F4F6F8] px-3.5 py-2.5 text-sm text-[#111827] placeholder-[#6B7280] focus:border-[#007A5A] focus:bg-white focus:outline-none"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="mb-1 block text-xs font-semibold text-[#374151]">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-[#CBD3DA] bg-[#F4F6F8] px-3.5 py-2.5 text-sm text-[#111827] placeholder-[#6B7280] focus:border-[#007A5A] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="mb-1 block text-xs font-semibold text-[#374151]">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-[#CBD3DA] bg-[#F4F6F8] px-3.5 py-2.5 text-sm text-[#111827] placeholder-[#6B7280] focus:border-[#007A5A] focus:bg-white focus:outline-none"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#991B1B]"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#007A5A] py-2.5 text-sm font-bold text-white transition hover:bg-[#00664B] disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {mode === "login" ? "Log in" : "Create account"}
          </button>
        </form>

        <div className="mt-4 border-t border-[#E3E8EC] pt-3.5">
          <p className="mb-2 text-[11px] font-semibold text-[#6B7280]">Quick demo login</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillDemo("fan")}
              className="rounded-full border border-[#E3E8EC] bg-[#F4F6F8] px-3 py-1.5 text-xs font-semibold text-[#111827] transition hover:border-[#007A5A] hover:bg-[#E6F4EF] hover:text-[#044A39]"
            >
              Demo Fan
            </button>
            <button
              type="button"
              onClick={() => fillDemo("admin")}
              className="rounded-full border border-[#E3E8EC] bg-[#F4F6F8] px-3 py-1.5 text-xs font-semibold text-[#111827] transition hover:border-[#D97706] hover:bg-[#FEF3C7] hover:text-[#92400E]"
            >
              Demo Admin
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
