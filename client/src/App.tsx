import { useEffect, useState } from "react";
import { AskAiPanel } from "./components/AskAiPanel";
import { AuthModal } from "./components/AuthModal";
import { BallFeed } from "./components/BallFeed";
import { BottomNav, type AppTab } from "./components/BottomNav";
import { ChatPanel } from "./components/ChatPanel";
import { Header } from "./components/Header";
import { PredictionsPanel } from "./components/PredictionsPanel";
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

  const {
    match,
    balls,
    chatMessages,
    summaries,
    status,
    loading,
    error,
    lastSeq,
    replayedCount,
    retry,
  } = useMatchSocket("demo");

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

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-5 sm:px-6 sm:py-6">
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

          {/* Side Panel: Predict / Leaderboard / Chat / Ask AI */}
          <aside
            className={`space-y-4 ${
              activeTab !== "live" ? "block" : "hidden"
            } md:col-span-5 md:block`}
          >
            {(activeTab === "predict" || activeTab === "live") && (
              <PredictionsPanel
                match={match}
                lastSeq={lastSeq}
                user={user}
                token={token}
                onRequireAuth={() => setAuthOpen(true)}
              />
            )}

            {(activeTab === "chat" || activeTab === "live") && (
              <ChatPanel
                matchId="demo"
                messages={chatMessages}
                user={user}
                token={token}
                onRequireAuth={() => setAuthOpen(true)}
              />
            )}

            {(activeTab === "ask" || activeTab === "live") && (
              <AskAiPanel matchId="demo" summaries={summaries} />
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
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[var(--line-strong)] bg-[#18201D] px-4 py-2 text-xs font-semibold text-[#F2F7F4] md:bottom-6"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
