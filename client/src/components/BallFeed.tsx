import { AlertCircle, RefreshCw } from "lucide-react";
import type { BallMessage } from "../types";

interface BallFeedProps {
  balls: BallMessage[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

function getBadgeClasses(eventType: string) {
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
      return "bg-[#18201D] text-[#9BB0A5]";
    default:
      return "bg-[#19C37D]/18 text-[#4ADE80]";
  }
}

function getBadgeLabel(eventType: string) {
  if (eventType === "dot") return "0";
  if (eventType === "wicket") return "W";
  if (eventType === "wide") return "WD";
  return eventType;
}

export function BallFeed({ balls, loading, error, onRetry }: BallFeedProps) {
  return (
    <section
      aria-label="Ball by ball commentary"
      className="rounded-2xl border border-[var(--line-subtle)] bg-[#121816] p-4 sm:p-5"
    >
      <div className="flex items-center justify-between border-b border-[var(--line-subtle)] pb-3">
        <h2 className="text-sm font-bold text-[#F2F7F4]">Ball-by-ball commentary</h2>
        <span className="text-xs text-[#6C8076] tabular-nums">
          {balls.length} {balls.length === 1 ? "ball" : "balls"}
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F04438]/12 p-3.5 text-xs text-[#FCA5A5]"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#F04438]" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#F04438] px-3 py-1 text-xs font-bold text-white hover:bg-[#dc2626]"
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {loading && balls.length === 0 ? (
        <div className="divide-y divide-[var(--line-subtle)]">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="flex items-start gap-3.5 py-4">
              <div className="h-9 w-9 shrink-0 animate-pulse rounded-lg bg-[#18201D]" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-36 animate-pulse rounded bg-[#18201D]" />
                <div className="h-4 w-full animate-pulse rounded bg-[#18201D]" />
              </div>
            </div>
          ))}
        </div>
      ) : balls.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-sm font-semibold text-[#F2F7F4]">No deliveries yet</p>
          <p className="mt-1 text-xs text-[#9BB0A5]">
            Live balls stream automatically every 2.5 seconds.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--line-subtle)]" aria-live="polite">
          {balls.map((ball, index) => (
            <li
              key={ball.seq}
              className={`flex items-start gap-3.5 py-3.5 ${
                index === 0 ? "animate-ball-in" : ""
              }`}
            >
              <div className="flex w-10 shrink-0 flex-col items-center gap-1">
                <span className="text-[11px] font-bold text-[#9BB0A5] tabular-nums">
                  {ball.over - 1}.{ball.ballInOver}
                </span>
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-extrabold ${getBadgeClasses(
                    ball.eventType
                  )}`}
                  aria-label={`Event ${ball.eventType}`}
                >
                  {getBadgeLabel(ball.eventType)}
                </span>
              </div>

              <div className="min-w-0 flex-1 pt-0.5">
                <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                  <span className="font-semibold text-[#9BB0A5]">
                    {ball.bowler} to <span className="text-[#F2F7F4]">{ball.batter}</span>
                  </span>
                  <span className="text-[11px] text-[#6C8076] tabular-nums">
                    {ball.score.runs}/{ball.score.wickets} · #{ball.seq}
                  </span>
                </div>
                <p className="mt-1 text-sm leading-relaxed text-[#E3ECE7]">
                  {ball.commentary}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
