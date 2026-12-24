import { useEffect, useState } from "react";
import { MessageSquare, Sparkles, Trophy } from "lucide-react";
import { AuthModal } from "./components/AuthModal";
import { BallFeed } from "./components/BallFeed";
import { BottomNav, type AppTab } from "./components/BottomNav";
import { Header } from "./components/Header";
import { Scoreboard } from "./components/Scoreboard";
import { useMatchSocket } from "./hooks/useMatchSocket";
import { getMe, simulateBall } from "./lib/api";
import type { User } from "./types";

const TOKEN_KEY = "krikbuzz_token";

export default function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState<User | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<AppTab>("live");
  const [simulating, setSimulating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const { match, balls, status, loading, error, lastSeq, replayedCount, retry } =
    useMatchSocket("demo");

  useEffect(() => {
    if (!token) {
      setUser(null);
      return;
    }
    let cancelled = false;
    getMe(token)
      .then((res) => {
        if (!cancelled) setUser(res.user);
      })
      .catch(() => {
        if (!cancelled) {
          localStorage.removeItem(TOKEN_KEY);
          setToken(null);
          setUser(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  function handleAuthSuccess(newToken: string, newUser: User) {
    localStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
    setUser(newUser);
    setToast(`Signed in as ${newUser.name}`);
  }

  function handleLogout() {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setToast("Signed out");
  }

  async function handleSimulate() {
    if (!token) return;
    setSimulating(true);
    try {
      const res = await simulateBall("demo", token);
      setToast(`Simulated ball #${res.ball.seq} (${res.ball.eventType})`);
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Failed to simulate ball");
    } finally {
      setSimulating(false);
    }
  }

  return (
    <div className="min-h-screen pb-20 md:pb-8">
      <Header
        status={status}
        user={user}
        onOpenAuth={() => setAuthOpen(true)}
        onLogout={handleLogout}
      />

      <main className="mx-auto max-w-5xl space-y-5 px-4 py-5">
        <Scoreboard
          match={match}
          recentBalls={balls}
          loading={loading}
          lastSeq={lastSeq}
          replayedCount={replayedCount}
          isAdmin={user?.role === "admin"}
          simulating={simulating}
          onSimulate={handleSimulate}
        />

        <div className="grid gap-5 md:grid-cols-12">
          {/* Primary Feed (always visible on desktop, or when Live tab active on mobile) */}
          <div className={`${activeTab === "live" ? "block" : "hidden"} md:col-span-7 md:block`}>
            <BallFeed balls={balls} loading={loading} error={error} onRetry={retry} />
          </div>

          {/* Side Panel for Predict / Chat / Ask AI (wired up on Days 3 & 4) */}
          <aside
            className={`space-y-4 ${
              activeTab !== "live" ? "block" : "hidden"
            } md:col-span-5 md:block`}
          >
            {(activeTab === "predict" || activeTab === "live") && (
              <section
                aria-label="Predictions"
                className="rounded-2xl border border-slate-800/90 bg-[#0f1624]/85 p-4"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Trophy className="h-4 w-4 text-amber-400" aria-hidden="true" />
                  Over Predictions & Leaderboard
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  Predict runs (<span className="text-slate-200">0-5</span>,{" "}
                  <span className="text-slate-200">6-10</span>,{" "}
                  <span className="text-slate-200">11+</span>) before each over starts. Exact
                  guess = <strong className="text-emerald-400">10 pts</strong>, adjacent ={" "}
                  <strong className="text-sky-400">3 pts</strong>. Coming in Day 3.
                </p>
              </section>
            )}

            {(activeTab === "chat" || activeTab === "live") && (
              <section
                aria-label="Fan chat"
                className="rounded-2xl border border-slate-800/90 bg-[#0f1624]/85 p-4"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <MessageSquare className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  Live Fan Chat
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  Real-time match chat with 5 messages / 10s rate limit and AI moderation (HTTP
                  422). Coming in Day 3.
                </p>
              </section>
            )}

            {(activeTab === "ask" || activeTab === "live") && (
              <section
                aria-label="Ask the match AI"
                className="rounded-2xl border border-slate-800/90 bg-[#0f1624]/85 p-4"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Sparkles className="h-4 w-4 text-sky-400" aria-hidden="true" />
                  Ask the Match (AI)
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  Ask grounded questions from stored match data — plus 1-line AI commentary on
                  every ball. Coming in Day 4.
                </p>
              </section>
            )}
          </aside>
        </div>
      </main>

      <BottomNav activeTab={activeTab} onChange={setActiveTab} />

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={handleAuthSuccess}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full border border-slate-700 bg-slate-900/95 px-4 py-2 text-xs font-medium text-slate-100 shadow-xl md:bottom-6"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
