import { AlertCircle, RefreshCw } from "lucide-react";
import type { BallMessage } from "../types";

interface BallFeedProps {
  balls: BallMessage[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onSelectPlayer: (name: string) => void;
}

function getBadgeClasses(eventType: string) {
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
      return "bg-[#E6F4EF] text-[#045C45]";
  }
}

function getBadgeLabel(eventType: string) {
  if (eventType === "dot") return "0";
  if (eventType === "wicket") return "W";
  if (eventType === "wide") return "WD";
  return eventType;
}

export function BallFeed({ balls, loading, error, onRetry, onSelectPlayer }: BallFeedProps) {
  return (
    <section
      aria-label="Ball by ball commentary"
      className="rounded-2xl border border-[#E3E8EC] bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="flex items-center justify-between border-b border-[#E3E8EC] pb-3">
        <h2 className="text-sm font-bold text-[#111827]">Ball-by-ball commentary</h2>
        <span className="text-xs font-medium text-[#6B7280] tabular-nums">
          {balls.length} {balls.length === 1 ? "ball" : "balls"}
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#FEF2F2] p-3.5 text-xs text-[#991B1B] ring-1 ring-[#FECACA]"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#DC2626]" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#DC2626] px-3 py-1 text-xs font-bold text-white hover:bg-[#B91C1C]"
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {loading && balls.length === 0 ? (
        <div className="divide-y divide-[#E3E8EC]">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="flex items-start gap-3.5 py-4">
              <div className="h-9 w-9 shrink-0 animate-pulse rounded-lg bg-[#EEF1F4]" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-36 animate-pulse rounded bg-[#EEF1F4]" />
                <div className="h-4 w-full animate-pulse rounded bg-[#EEF1F4]" />
              </div>
            </div>
          ))}
        </div>
      ) : balls.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-sm font-semibold text-[#111827]">No deliveries yet</p>
          <p className="mt-1 text-xs text-[#6B7280]">
            Live balls stream automatically every 2.5 seconds.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[#E3E8EC]" aria-live="polite">
          {balls.map((ball, index) => (
            <li
              key={ball.seq}
              className={`flex items-start gap-3.5 py-3.5 ${
                index === 0 ? "animate-ball-in" : ""
              }`}
            >
              <div className="flex w-10 shrink-0 flex-col items-center gap-1">
                <span className="text-[11px] font-bold text-[#4B5563] tabular-nums">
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
                  <span className="font-medium text-[#6B7280]">
                    <button
                      type="button"
                      onClick={() => onSelectPlayer(ball.bowler)}
                      className="font-medium text-[#4B5563] underline-offset-2 hover:text-[#044A39] hover:underline"
                    >
                      {ball.bowler}
                    </button>{" "}
                    to{" "}
                    <button
                      type="button"
                      onClick={() => onSelectPlayer(ball.batter)}
                      className="font-semibold text-[#111827] underline-offset-2 hover:text-[#044A39] hover:underline"
                    >
                      {ball.batter}
                    </button>
                  </span>
                  <span className="text-[11px] text-[#6B7280] tabular-nums">
                    {ball.score.runs}/{ball.score.wickets} · #{ball.seq}
                  </span>
                </div>
                <p className="mt-1 text-sm leading-relaxed text-[#1F2937]">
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
