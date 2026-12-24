import { useEffect, useState } from "react";
import { AskAiPanel } from "./components/AskAiPanel";
import { AuthModal } from "./components/AuthModal";
import { BallFeed } from "./components/BallFeed";
import { BottomNav, type AppTab } from "./components/BottomNav";
import { ChatPanel } from "./components/ChatPanel";
import { EventBurst } from "./components/EventBurst";
import { Header } from "./components/Header";
import { IntroSplash } from "./components/IntroSplash";
import { PredictionsPanel } from "./components/PredictionsPanel";
import { Scoreboard } from "./components/Scoreboard";
import { WagonWheelSection } from "./components/WagonWheelSection";
import { useMatchSocket } from "./hooks/useMatchSocket";
import { getMe, simulateBall } from "./lib/api";
import type { User } from "./types";

const TOKEN_KEY = "krikbuzz_token";
const SPLASH_KEY = "krikbuzz_splash_seen";

export default function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState<User | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<AppTab>("live");
  const [simulating, setSimulating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SPLASH_KEY) !== "1";
    } catch {
      return true;
    }
  });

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

  function handleSplashComplete() {
    try {
      sessionStorage.setItem(SPLASH_KEY, "1");
    } catch {
      // Ignore storage errors
    }
    setShowSplash(false);
  }

  return (
    <div className="min-h-screen pb-20 md:pb-8">
      {showSplash && <IntroSplash onComplete={handleSplashComplete} />}

      <EventBurst latestBall={balls[0] || null} />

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
          {/* Primary Feed + Wagon Wheel */}
          <div className={`${activeTab === "live" ? "block" : "hidden"} space-y-5 md:col-span-7 md:block`}>
            <WagonWheelSection balls={balls} />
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
