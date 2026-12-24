import { Fragment } from "react";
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
      return "bg-[#EDE9FE] text-[#6D28D9]";
    case "dot":
      return "bg-[#EEF1F4] text-[#6B7280]";
    default:
      return "bg-[#E6F4EF] text-[#045C45]";
  }
}

function getRowHighlight(eventType: string) {
  if (eventType === "wicket") return "bg-[#FEF2F2]/65";
  if (eventType === "6") return "bg-[#FFFBEB]/75";
  if (eventType === "4") return "bg-[#EFF6FF]/65";
  return "";
}

function getBadgeLabel(eventType: string) {
  if (eventType === "dot") return "•";
  if (eventType === "wicket") return "W";
  if (eventType === "wide") return "Wd";
  return eventType;
}

export function BallFeed({ balls, loading, error, onRetry, onSelectPlayer }: BallFeedProps) {
  return (
    <section
      aria-label="Ball by ball commentary"
      className="rounded-2xl border border-[#E3E8EC] bg-white shadow-xs"
    >
      <div className="flex items-center justify-between border-b border-[#E3E8EC] px-4 py-3 sm:px-5">
        <h2 className="text-sm font-bold text-[#111827]">Ball-by-ball commentary</h2>
        <span className="text-xs font-medium text-[#6B7280] tabular-nums">
          {balls.length} {balls.length === 1 ? "ball" : "balls"}
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="m-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#FEF2F2] p-3.5 text-xs text-[#991B1B] ring-1 ring-[#FECACA]"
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
        <div className="divide-y divide-[#E3E8EC] px-4 sm:px-5">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="flex items-center gap-3 py-3.5">
              <div className="h-4 w-8 animate-pulse rounded bg-[#EEF1F4]" />
              <div className="h-7 w-7 shrink-0 animate-pulse rounded-md bg-[#EEF1F4]" />
              <div className="h-4 flex-1 animate-pulse rounded bg-[#EEF1F4]" />
            </div>
          ))}
        </div>
      ) : balls.length === 0 ? (
        <div className="px-4 py-12 text-center">
          <p className="text-sm font-semibold text-[#111827]">No deliveries yet</p>
          <p className="mt-1 text-xs text-[#6B7280]">
            Live balls stream automatically every 2.5 seconds.
          </p>
        </div>
      ) : (
        <ul
          className="max-h-[560px] divide-y divide-[#EEF1F4] overflow-y-auto"
          aria-live="polite"
        >
          {balls.map((ball, index) => {
            const prevBall = index > 0 ? balls[index - 1] : null;
            const showOverDivider =
              prevBall && (prevBall.over !== ball.over || prevBall.innings !== ball.innings);

            return (
              <Fragment key={ball.seq}>
                {showOverDivider && (
                  <li
                    aria-label={`End of over ${ball.over}`}
                    className="flex items-center justify-between bg-[#F4F6F8] px-4 py-1.5 text-[11px] font-bold text-[#4B5563] sm:px-5"
                  >
                    <span>
                      End of Over {ball.over} · Innings {ball.innings}
                    </span>
                    <span className="tabular-nums text-[#044A39]">
                      {ball.score.runs}/{ball.score.wickets} ({ball.score.overs})
                    </span>
                  </li>
                )}

                <li
                  title={`Delivery #${ball.seq} · ${ball.bowler} to ${ball.batter}`}
                  className={`flex items-start gap-3 px-4 py-2.5 transition-colors hover:bg-[#F9FAFB] sm:px-5 ${getRowHighlight(
                    ball.eventType
                  )} ${index === 0 ? "animate-ball-in" : ""}`}
                >
                  {/* Crisp horizontal over + event badge */}
                  <span className="w-8 shrink-0 pt-1 text-right text-xs font-bold text-[#4B5563] tabular-nums">
                    {ball.over - 1}.{ball.ballInOver}
                  </span>

                  <span
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[11px] font-extrabold ${getBadgeClasses(
                      ball.eventType
                    )}`}
                    aria-label={`Event ${ball.eventType}`}
                  >
                    {getBadgeLabel(ball.eventType)}
                  </span>

                  {/* Clean commentary copy */}
                  <div className="min-w-0 flex-1 pt-0.5">
                    <p className="text-[13px] leading-snug text-[#1F2937]">
                      <button
                        type="button"
                        onClick={() => onSelectPlayer(ball.bowler)}
                        className="font-semibold text-[#4B5563] underline-offset-2 hover:text-[#044A39] hover:underline"
                      >
                        {ball.bowler}
                      </button>{" "}
                      to{" "}
                      <button
                        type="button"
                        onClick={() => onSelectPlayer(ball.batter)}
                        className="font-bold text-[#111827] underline-offset-2 hover:text-[#044A39] hover:underline"
                      >
                        {ball.batter}
                      </button>
                      <span className="mx-1.5 text-[#CBD3DA]" aria-hidden="true">
                        —
                      </span>
                      <span>{ball.commentary}</span>
                    </p>
                  </div>

                  {/* Quiet right-aligned score */}
                  <span className="shrink-0 pt-1 text-[11px] font-semibold text-[#6B7280] tabular-nums">
                    {ball.score.runs}/{ball.score.wickets}
                  </span>
                </li>
              </Fragment>
            );
          })}
        </ul>
      )}
    </section>
  );
}
