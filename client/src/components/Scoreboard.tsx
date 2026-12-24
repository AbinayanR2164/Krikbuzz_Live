import { useEffect, useRef } from "react";
import gsap from "gsap";
import { Loader2, Play } from "lucide-react";
import type { BallMessage, Match } from "../types";
import { useTilt3D } from "../hooks/useTilt3D";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { TeamFlag } from "./TeamFlag";

interface ScoreboardProps {
  match: Match | null;
  recentBalls: BallMessage[];
  loading: boolean;
  lastSeq: number;
  replayedCount: number;
  isAdmin: boolean;
  simulating: boolean;
  onSimulate: () => void;
  onSelectPlayer: (name: string) => void;
}

function getBallPillStyle(eventType: string) {
  switch (eventType) {
    case "4":
      return "bg-[#1D4ED8] text-white";
    case "6":
      return "bg-[#D97706] text-white";
    case "wicket":
      return "bg-[#DC2626] text-white";
    case "wide":
      return "bg-[#EDE9FE] text-[#6D28D9] ring-1 ring-[#DDD6FE]";
    case "dot":
      return "bg-[#EEF1F4] text-[#4B5563]";
    default:
      return "bg-[#E6F4EF] text-[#045C45] ring-1 ring-[#C2E5D8]";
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
  onSelectPlayer,
}: ScoreboardProps) {
  const tiltRef = useTilt3D<HTMLDivElement>(2.0);
  const scoreNumRef = useRef<HTMLHeadingElement | null>(null);
  const reducedMotion = useReducedMotion();
  const prevScoreKeyRef = useRef<string>("");

  useEffect(() => {
    if (!match || !scoreNumRef.current) return;
    const key = `${match.runs}/${match.wickets}`;
    if (prevScoreKeyRef.current && prevScoreKeyRef.current !== key && !reducedMotion) {
      gsap.fromTo(
        scoreNumRef.current,
        { scale: 1.08, y: -3 },
        { scale: 1, y: 0, duration: 0.32, ease: "back.out(2.2)" }
      );
    }
    prevScoreKeyRef.current = key;
  }, [match?.runs, match?.wickets, reducedMotion]);

  if (loading && !match) {
    return (
      <div className="scoreboard-glitter-wrap">
        <section className="rounded-[15px] bg-white p-6">
          <div className="h-4 w-48 animate-pulse rounded bg-[#EEF1F4]" />
          <div className="mt-5 h-16 w-60 animate-pulse rounded bg-[#EEF1F4]" />
          <div className="mt-5 flex gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-8 w-8 animate-pulse rounded-lg bg-[#EEF1F4]" />
            ))}
          </div>
        </section>
      </div>
    );
  }

  if (!match) return null;

  const last6 = recentBalls.slice(0, 6).reverse();
  const isChasing = match.innings === 2 && match.target !== null;
  const runsNeeded = isChasing ? Math.max(0, (match.target || 0) - match.runs) : null;
  const [ovWhole, ovPart] = (match.overs || "0.0").split(".").map((n) => Number(n) || 0);
  const currentLegalBalls = ovWhole * 6 + ovPart;
  const ballsRemaining = isChasing ? Math.max(0, match.oversLimit * 6 - currentLegalBalls) : null;
  const chaseProgress =
    isChasing && match.target ? Math.min(100, Math.round((match.runs / match.target) * 100)) : 0;
  const requiredRate =
    isChasing && runsNeeded !== null && ballsRemaining && ballsRemaining > 0
      ? ((runsNeeded * 6) / ballsRemaining).toFixed(2)
      : null;

  return (
    <div ref={tiltRef} className="scoreboard-glitter-wrap">
      <section
        aria-label="Live scoreboard"
        className="rounded-[15px] bg-white p-5 sm:p-6"
      >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E8EC] pb-3.5">
        {/* Clean Flag VS Match Header (like broadcast match cards) */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <TeamFlag code={match.teamA} size="md" />
            <span
              className={`font-display text-xl font-extrabold tracking-wide ${
                match.battingTeam === match.teamA ? "text-[#111827]" : "text-[#6B7280]"
              }`}
            >
              {match.teamA}
            </span>
          </div>
          <span className="rounded-full bg-[#F4F6F8] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">
            vs
          </span>
          <div className="flex items-center gap-2">
            <TeamFlag code={match.teamB} size="md" />
            <span
              className={`font-display text-xl font-extrabold tracking-wide ${
                match.battingTeam === match.teamB ? "text-[#111827]" : "text-[#6B7280]"
              }`}
            >
              {match.teamB}
            </span>
          </div>
          <span className="hidden text-xs font-medium text-[#6B7280] sm:inline">
            · Innings {match.innings} of 2 · {match.oversLimit} overs
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span
            title="Latest delivery sequence number"
            className="rounded-md bg-[#F4F6F8] px-2 py-1 text-[11px] font-semibold text-[#4B5563] tabular-nums"
          >
            Seq #{lastSeq}
          </span>
          {isAdmin && (
            <button
              type="button"
              onClick={onSimulate}
              disabled={simulating}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#D97706] px-3 py-1 text-xs font-bold text-white transition hover:bg-[#B45309] disabled:opacity-60"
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

      <div className="mt-5 flex flex-wrap items-end justify-between gap-6">
        <div aria-live="polite" aria-atomic="true">
          <div className="flex items-center gap-3">
            <TeamFlag code={match.battingTeam} size="lg" />
            <div className="flex items-baseline gap-2.5">
              <span className="font-display text-3xl font-bold tracking-wide text-[#044A39] sm:text-4xl">
                {match.battingTeam}
              </span>
              <h1
                ref={scoreNumRef}
                className="font-display text-6xl font-extrabold leading-none tracking-tight text-[#111827] tabular-nums sm:text-7xl will-change-transform"
              >
                {match.runs}/{match.wickets}
              </h1>
              <span className="font-display text-2xl font-semibold text-[#6B7280] tabular-nums">
                ({match.overs})
              </span>
            </div>
          </div>

          {isChasing && runsNeeded !== null ? (
            <div className="mt-3 max-w-md space-y-1.5">
              <p className="text-xs font-semibold text-[#B45309]">
                Target {match.target} · Need <strong>{runsNeeded}</strong>{" "}
                {runsNeeded === 1 ? "run" : "runs"}
                {ballsRemaining !== null ? ` from ${ballsRemaining} balls` : ""}
              </p>
              <div
                className="h-2 w-full overflow-hidden rounded-full bg-[#EAEFF2]"
                role="progressbar"
                aria-valuenow={chaseProgress}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Chase progress toward target"
              >
                <div
                  className="h-full rounded-full bg-[#007A5A] transition-all duration-500"
                  style={{ width: `${chaseProgress}%` }}
                />
              </div>
            </div>
          ) : (
            <p className="mt-2.5 text-xs text-[#6B7280]">
              {match.bowlingTeam} bowling · Live updates every 2.5s
            </p>
          )}
        </div>

        <div className="flex items-center gap-6 border-t border-[#E3E8EC] pt-3 sm:border-t-0 sm:pt-0">
          <div>
            <p className="text-[11px] font-medium text-[#6B7280]">CRR</p>
            <p className="font-display text-3xl font-bold text-[#007A5A] tabular-nums">
              {match.runRate.toFixed(2)}
            </p>
          </div>
          {requiredRate && (
            <div>
              <p className="text-[11px] font-medium text-[#6B7280]">RRR</p>
              <p className="font-display text-3xl font-bold text-[#D97706] tabular-nums">
                {requiredRate}
              </p>
            </div>
          )}
          <div>
            <p className="text-[11px] font-medium text-[#6B7280]">Fielding</p>
            <p className="font-display text-3xl font-bold text-[#111827]">
              {match.bowlingTeam}
            </p>
          </div>
        </div>
      </div>

      {/* Active Players (clickable for details modal) */}
      {recentBalls[0] && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#E3E8EC] pt-3.5 text-xs">
          <span className="font-semibold text-[#6B7280]">On crease</span>
          <button
            type="button"
            onClick={() => onSelectPlayer(recentBalls[0].batter)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E3E8EC] bg-[#F4F6F8] px-3 py-1 font-semibold text-[#111827] transition hover:border-[#007A5A] hover:bg-[#E6F4EF] hover:text-[#044A39]"
          >
            <TeamFlag code={match.battingTeam} size="sm" className="!h-3 !w-4.5" />
            {recentBalls[0].batter}
          </button>
          <span className="font-semibold text-[#6B7280]">Bowling</span>
          <button
            type="button"
            onClick={() => onSelectPlayer(recentBalls[0].bowler)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E3E8EC] bg-[#F4F6F8] px-3 py-1 font-semibold text-[#111827] transition hover:border-[#007A5A] hover:bg-[#E6F4EF] hover:text-[#044A39]"
          >
            <TeamFlag code={match.bowlingTeam} size="sm" className="!h-3 !w-4.5" />
            {recentBalls[0].bowler}
          </button>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E3E8EC] pt-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold text-[#6B7280]">Last 6</span>
          {last6.length === 0 ? (
            <span className="text-xs text-[#6B7280]">Waiting for first delivery…</span>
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
          <span className="rounded-full bg-[#EFF6FF] px-2.5 py-1 text-[11px] font-semibold text-[#1D4ED8] ring-1 ring-[#BFDBFE]">
            Caught up {replayedCount} missed {replayedCount === 1 ? "ball" : "balls"}
          </span>
        )}
      </div>
      </section>
    </div>
  );
}
