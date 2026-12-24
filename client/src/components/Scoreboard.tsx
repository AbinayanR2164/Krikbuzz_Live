import { useEffect, useRef } from "react";
import gsap from "gsap";
import { Loader2, Play } from "lucide-react";
import type { BallMessage, Match } from "../types";
import { useTilt3D } from "../hooks/useTilt3D";
import { useReducedMotion } from "../hooks/useReducedMotion";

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
      return "bg-[#38BDF8] text-[#0B0F0E]";
    case "6":
      return "bg-[#F59E0B] text-[#0B0F0E]";
    case "wicket":
      return "bg-[#F04438] text-white";
    case "wide":
      return "bg-[#A78BFA]/20 text-[#D8B4FE]";
    case "dot":
      return "bg-[#18201D] text-[#6C8076]";
    default:
      return "bg-[#19C37D]/18 text-[#4ADE80]";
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
  const tiltRef = useTilt3D<HTMLElement>(2.2);
  const scoreNumRef = useRef<HTMLHeadingElement | null>(null);
  const reducedMotion = useReducedMotion();
  const prevScoreKeyRef = useRef<string>("");

  useEffect(() => {
    if (!match || !scoreNumRef.current) return;
    const key = `${match.runs}/${match.wickets}`;
    if (prevScoreKeyRef.current && prevScoreKeyRef.current !== key && !reducedMotion) {
      gsap.fromTo(
        scoreNumRef.current,
        { scale: 1.09, y: -4 },
        { scale: 1, y: 0, duration: 0.34, ease: "back.out(2.2)" }
      );
    }
    prevScoreKeyRef.current = key;
  }, [match?.runs, match?.wickets, reducedMotion]);

  if (loading && !match) {
    return (
      <section className="rounded-2xl border border-[var(--line-subtle)] bg-[#121816] p-6">
        <div className="h-4 w-48 animate-pulse rounded bg-[#18201D]" />
        <div className="mt-5 h-16 w-60 animate-pulse rounded bg-[#18201D]" />
        <div className="mt-5 flex gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-9 w-9 animate-pulse rounded-lg bg-[#18201D]" />
          ))}
        </div>
      </section>
    );
  }

  if (!match) return null;

  const last6 = recentBalls.slice(0, 6).reverse();
  const isChasing = match.innings === 2 && match.target !== null;
  const runsNeeded = isChasing ? Math.max(0, (match.target || 0) - match.runs) : null;
  const ballsRemaining = isChasing ? Math.max(0, match.oversLimit * 6 - match.legalBalls) : null;
  const chaseProgress =
    isChasing && match.target ? Math.min(100, Math.round((match.runs / match.target) * 100)) : 0;
  const requiredRate =
    isChasing && runsNeeded !== null && ballsRemaining && ballsRemaining > 0
      ? ((runsNeeded * 6) / ballsRemaining).toFixed(2)
      : null;

  return (
    <section
      ref={tiltRef}
      aria-label="Live scoreboard"
      className="rounded-2xl border border-[var(--line-subtle)] bg-[#121816] p-5 sm:p-6"
    >
      {/* Top match row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#9BB0A5]">
          <span className="font-bold text-[#F2F7F4]">
            {match.teamA} vs {match.teamB}
          </span>
          <span aria-hidden="true" className="text-[#6C8076]">
            /
          </span>
          <span>Innings {match.innings} of 2</span>
          <span aria-hidden="true" className="text-[#6C8076]">
            /
          </span>
          <span className="tabular-nums">{match.oversLimit} overs</span>
        </div>

        <div className="flex items-center gap-2">
          <span
            title="Latest delivery sequence number"
            className="rounded-md bg-[#18201D] px-2 py-1 text-[11px] font-semibold text-[#9BB0A5] tabular-nums"
          >
            Seq #{lastSeq}
          </span>
          {isAdmin && (
            <button
              type="button"
              onClick={onSimulate}
              disabled={simulating}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F59E0B] px-3 py-1 text-xs font-bold text-[#0B0F0E] transition hover:bg-[#fbbf24] disabled:opacity-60"
            >
              {simulating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Play className="h-3 w-3 fill-current" aria-hidden="true" />
              )}
              Simulate ball
            </button>
          )}
        </div>
      </div>

      {/* Main scoreboard display */}
      <div className="mt-5 flex flex-wrap items-end justify-between gap-6">
        <div aria-live="polite" aria-atomic="true">
          <div className="flex items-baseline gap-3">
            <span className="font-display text-3xl font-bold tracking-wide text-[#9BB0A5] sm:text-4xl">
              {match.battingTeam}
            </span>
            <h1
              ref={scoreNumRef}
              className="font-display text-6xl font-extrabold leading-none tracking-tight text-[#F2F7F4] tabular-nums sm:text-7xl will-change-transform"
            >
              {match.runs}/{match.wickets}
            </h1>
            <span className="font-display text-2xl font-semibold text-[#9BB0A5] tabular-nums">
              ({match.overs})
            </span>
          </div>

          {isChasing && runsNeeded !== null ? (
            <div className="mt-3 max-w-md space-y-1.5">
              <p className="text-xs font-medium text-[#F59E0B]">
                Target {match.target} · Need <strong>{runsNeeded}</strong>{" "}
                {runsNeeded === 1 ? "run" : "runs"}
                {ballsRemaining !== null ? ` from ${ballsRemaining} balls` : ""}
              </p>
              <div
                className="h-1.5 w-full overflow-hidden rounded-full bg-[#18201D]"
                role="progressbar"
                aria-valuenow={chaseProgress}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Chase progress toward target"
              >
                <div
                  className="h-full rounded-full bg-[#19C37D] transition-all duration-500"
                  style={{ width: `${chaseProgress}%` }}
                />
              </div>
            </div>
          ) : (
            <p className="mt-2.5 text-xs text-[#9BB0A5]">
              {match.bowlingTeam} bowling · Live updates every 2.5s
            </p>
          )}
        </div>

        {/* Clean side metrics */}
        <div className="flex items-center gap-6 border-t border-[var(--line-subtle)] pt-3 sm:border-t-0 sm:pt-0">
          <div>
            <p className="text-[11px] font-medium text-[#6C8076]">CRR</p>
            <p className="font-display text-3xl font-bold text-[#19C37D] tabular-nums">
              {match.runRate.toFixed(2)}
            </p>
          </div>
          {requiredRate && (
            <div>
              <p className="text-[11px] font-medium text-[#6C8076]">RRR</p>
              <p className="font-display text-3xl font-bold text-[#F59E0B] tabular-nums">
                {requiredRate}
              </p>
            </div>
          )}
          <div>
            <p className="text-[11px] font-medium text-[#6C8076]">Fielding</p>
            <p className="font-display text-3xl font-bold text-[#F2F7F4]">
              {match.bowlingTeam}
            </p>
          </div>
        </div>
      </div>

      {/* Recent deliveries strip */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line-subtle)] pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-medium text-[#6C8076]">Last 6</span>
          {last6.length === 0 ? (
            <span className="text-xs text-[#6C8076]">Waiting for first delivery…</span>
          ) : (
            last6.map((ball) => (
              <span
                key={ball.seq}
                title={`Over ${ball.over - 1}.${ball.ballInOver}: ${ball.commentary}`}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-xs font-extrabold tabular-nums transition-transform hover:scale-105 ${getBallPillStyle(
                  ball.eventType
                )}`}
              >
                {getBallLabel(ball.eventType)}
              </span>
            ))
          )}
        </div>

        {replayedCount > 0 && (
          <span className="rounded-full bg-[#38BDF8]/12 px-2.5 py-1 text-[11px] font-semibold text-[#38BDF8]">
            Caught up {replayedCount} missed {replayedCount === 1 ? "ball" : "balls"}
          </span>
        )}
      </div>
    </section>
  );
}
