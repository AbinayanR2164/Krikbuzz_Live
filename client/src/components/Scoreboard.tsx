import { Loader2, Play } from "lucide-react";
import type { BallMessage, Match } from "../types";

interface ScoreboardProps {
  match: Match | null;
  recentBalls: BallMessage[];
  loading: boolean;
  lastSeq: number;
  replayedCount: number;
  isAdmin: boolean;
  simulating: boolean;
  onSimulate: () => void;
}

function getBallPillStyle(eventType: string) {
  switch (eventType) {
    case "4":
      return "bg-sky-500/20 text-sky-300 ring-sky-500/50";
    case "6":
      return "bg-amber-500/20 text-amber-300 ring-amber-500/50";
    case "wicket":
      return "bg-rose-500/25 text-rose-300 ring-rose-500/60";
    case "wide":
      return "bg-purple-500/20 text-purple-300 ring-purple-500/40";
    case "dot":
      return "bg-slate-800 text-slate-400 ring-slate-700";
    default:
      return "bg-emerald-500/15 text-emerald-300 ring-emerald-500/40";
  }
}

function getBallLabel(eventType: string) {
  if (eventType === "dot") return "•";
  if (eventType === "wicket") return "W";
  if (eventType === "wide") return "Wd";
  return eventType;
}

export function Scoreboard({
  match,
  recentBalls,
  loading,
  lastSeq,
  replayedCount,
  isAdmin,
  simulating,
  onSimulate,
}: ScoreboardProps) {
  if (loading && !match) {
    return (
      <section className="rounded-2xl border border-slate-800 bg-[#0f1624]/90 p-5 shadow-xl">
        <div className="h-4 w-40 animate-pulse rounded bg-slate-800" />
        <div className="mt-4 h-12 w-48 animate-pulse rounded bg-slate-800" />
        <div className="mt-4 flex gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-8 w-8 animate-pulse rounded-full bg-slate-800" />
          ))}
        </div>
      </section>
    );
  }

  if (!match) return null;

  const last6 = recentBalls.slice(0, 6).reverse();
  const runsNeeded =
    match.innings === 2 && match.target !== null
      ? Math.max(0, match.target - match.runs)
      : null;

  return (
    <section
      aria-label="Live scoreboard"
      className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-[#101a2c] via-[#0d1524] to-[#0a101b] p-5 shadow-2xl"
    >
      <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-emerald-500/10 blur-3xl" />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-400">
            {match.title} · Innings {match.innings}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">
            {match.teamA} vs {match.teamB} · {match.oversLimit} overs/side
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            title="Latest delivery sequence number"
            className="rounded-md border border-slate-700/80 bg-slate-900/80 px-2 py-1 text-[11px] font-medium text-slate-400 tabular-nums"
          >
            Seq #{lastSeq}
          </span>
          {isAdmin && (
            <button
              type="button"
              onClick={onSimulate}
              disabled={simulating}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-400 disabled:opacity-60"
            >
              {simulating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Simulate ball
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div aria-live="polite" aria-atomic="true">
          <div className="flex items-baseline gap-2.5">
            <span className="text-lg font-bold tracking-wide text-slate-300">
              {match.battingTeam}
            </span>
            <span className="text-5xl font-extrabold tracking-tight text-white tabular-nums sm:text-6xl">
              {match.runs}/{match.wickets}
            </span>
            <span className="text-base font-medium text-slate-400 tabular-nums">
              ({match.overs} ov)
            </span>
          </div>
          {runsNeeded !== null && (
            <p className="mt-1.5 text-xs font-medium text-amber-300">
              Target {match.target} · Need {runsNeeded} {runsNeeded === 1 ? "run" : "runs"} to win
            </p>
          )}
        </div>

        <div className="flex items-center gap-4 text-right">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              CRR
            </p>
            <p className="text-xl font-bold text-emerald-400 tabular-nums">
              {match.runRate.toFixed(2)}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Bowling
            </p>
            <p className="text-sm font-semibold text-slate-200">{match.bowlingTeam}</p>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-3.5">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Last 6
          </span>
          <div className="flex items-center gap-1.5">
            {last6.length === 0 ? (
              <span className="text-xs text-slate-500">Waiting for first ball…</span>
            ) : (
              last6.map((ball) => (
                <span
                  key={ball.seq}
                  title={`Over ${ball.over}.${ball.ballInOver}: ${ball.commentary}`}
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ring-1 ${getBallPillStyle(
                    ball.eventType
                  )}`}
                >
                  {getBallLabel(ball.eventType)}
                </span>
              ))
            )}
          </div>
        </div>

        {replayedCount > 0 && (
          <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-medium text-sky-300">
            Caught up {replayedCount} missed {replayedCount === 1 ? "ball" : "balls"}
          </span>
        )}
      </div>
    </section>
  );
}
