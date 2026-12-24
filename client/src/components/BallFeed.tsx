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
      return "bg-sky-500 text-slate-950";
    case "6":
      return "bg-amber-400 text-slate-950";
    case "wicket":
      return "bg-rose-500 text-white";
    case "wide":
      return "bg-purple-500/25 text-purple-200 ring-1 ring-purple-400/50";
    case "dot":
      return "bg-slate-800 text-slate-300 ring-1 ring-slate-700";
    default:
      return "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40";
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
    <section aria-label="Ball by ball commentary" className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
          Ball-by-ball commentary
        </h2>
        <span className="text-xs text-slate-500 tabular-nums">
          {balls.length} {balls.length === 1 ? "delivery" : "deliveries"}
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/40 bg-rose-500/20 px-3 py-1 text-xs font-semibold text-rose-100 hover:bg-rose-500/30"
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {loading && balls.length === 0 ? (
        <div className="space-y-2.5">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="flex items-start gap-3 rounded-xl border border-slate-800/80 bg-[#0f1624]/80 p-3.5"
            >
              <div className="h-9 w-9 shrink-0 animate-pulse rounded-full bg-slate-800" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-32 animate-pulse rounded bg-slate-800" />
                <div className="h-4 w-full animate-pulse rounded bg-slate-800" />
              </div>
            </div>
          ))}
        </div>
      ) : balls.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-[#0f1624]/50 p-8 text-center">
          <p className="text-sm font-medium text-slate-300">No deliveries yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Live balls arrive automatically every 2.5 seconds.
          </p>
        </div>
      ) : (
        <ul className="space-y-2" aria-live="polite">
          {balls.map((ball, index) => (
            <li
              key={ball.seq}
              className={`flex items-start gap-3 rounded-xl border border-slate-800/80 bg-[#0f1624]/90 p-3.5 transition hover:border-slate-700 ${
                index === 0 ? "animate-ball-in ring-1 ring-emerald-500/25" : ""
              }`}
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${getBadgeClasses(
                  ball.eventType
                )}`}
                aria-label={`Event ${ball.eventType}`}
              >
                {getBadgeLabel(ball.eventType)}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-slate-300 tabular-nums">
                    <span>
                      {ball.over - 1}.{ball.ballInOver}
                    </span>
                    <span className="text-slate-600">•</span>
                    <span className="font-medium text-slate-400">
                      {ball.bowler} to {ball.batter}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 tabular-nums">
                    <span>
                      {ball.score.runs}/{ball.score.wickets}
                    </span>
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px]">
                      #{ball.seq}
                    </span>
                  </div>
                </div>
                <p className="mt-1 text-sm leading-relaxed text-slate-200">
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
