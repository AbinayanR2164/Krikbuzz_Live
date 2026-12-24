import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Loader2, Lock, Trophy } from "lucide-react";
import { getLeaderboard, getMyPredictions, submitPrediction } from "../lib/api";
import { useTilt3D } from "../hooks/useTilt3D";
import type { LeaderboardRow, Match, Prediction, PredictionBucket, User } from "../types";

interface PredictionsPanelProps {
  match: Match | null;
  lastSeq: number;
  user: User | null;
  token: string | null;
  onRequireAuth: () => void;
}

const BUCKETS: { id: PredictionBucket; label: string; hint: string }[] = [
  { id: "0-5", label: "0–5", hint: "Quiet over" },
  { id: "6-10", label: "6–10", hint: "Steady" },
  { id: "11+", label: "11+", hint: "Big over" },
];

function BucketTiltButton({
  label,
  hint,
  active,
  disabled,
  onClick,
}: {
  label: string;
  hint: string;
  active: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  const tiltRef = useTilt3D<HTMLButtonElement>(6);
  return (
    <button
      ref={tiltRef}
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`rounded-xl px-2 py-2.5 text-center transition disabled:opacity-45 ${
        active
          ? "border border-[#F59E0B] bg-[#F59E0B]/14 text-[#FCD34D]"
          : "border border-[var(--line-subtle)] bg-[#18201D] text-[#F2F7F4] hover:border-[var(--line-strong)]"
      }`}
    >
      <div className="font-display text-xl font-bold tabular-nums">{label}</div>
      <div className="text-[10px] text-[#9BB0A5]">{hint}</div>
    </button>
  );
}

function getNextPredictableTarget(match: Match | null): { innings: number; over: number } | null {
  if (!match) return null;
  const completedOvers = Number((match.overs || "0.0").split(".")[0]) || 0;
  const ballPart = Number((match.overs || "0.0").split(".")[1]) || 0;
  const nextOver = ballPart === 0 ? completedOvers + 1 : completedOvers + 2;

  if (nextOver <= match.oversLimit) {
    return { innings: match.innings, over: nextOver };
  }
  if (match.innings === 1) {
    return { innings: 2, over: 1 };
  }
  return null;
}

export function PredictionsPanel({
  match,
  lastSeq,
  user,
  token,
  onRequireAuth,
}: PredictionsPanelProps) {
  const [selectedBucket, setSelectedBucket] = useState<PredictionBucket>("6-10");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardRow[]>([]);
  const [view, setView] = useState<"predict" | "leaderboard">("predict");

  const matchId = match?.id || "demo";
  const target = getNextPredictableTarget(match);

  const refreshData = useCallback(async () => {
    try {
      const lbRes = await getLeaderboard(matchId);
      setLeaderboard(lbRes.leaderboard);
      if (token) {
        const predRes = await getMyPredictions(matchId, token);
        setPredictions(predRes.predictions);
      } else {
        setPredictions([]);
      }
    } catch {
      // Keep previous data on transient failures
    }
  }, [matchId, token]);

  useEffect(() => {
    refreshData();
  }, [refreshData, lastSeq]);

  const alreadyPredicted = target
    ? predictions.some((p) => p.innings === target.innings && p.over === target.over)
    : false;

  async function handleSubmit() {
    if (!user || !token) {
      onRequireAuth();
      return;
    }
    if (!target) return;

    setSubmitting(true);
    setFeedback(null);
    try {
      await submitPrediction(
        matchId,
        { innings: target.innings, over: target.over, bucket: selectedBucket },
        token
      );
      setFeedback({
        type: "ok",
        text: `Locked "${selectedBucket}" for Innings ${target.innings}, Over ${target.over}.`,
      });
      await refreshData();
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Could not save prediction",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-label="Predictions and leaderboard"
      className="rounded-2xl border border-[var(--line-subtle)] bg-[#121816] p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-2 border-b border-[var(--line-subtle)] pb-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#F2F7F4]">
          <Trophy className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
          Over Predictions
        </div>
        <div className="flex rounded-full bg-[#18201D] p-0.5 text-[11px] font-bold">
          <button
            type="button"
            onClick={() => setView("predict")}
            className={`rounded-full px-3 py-1 transition ${
              view === "predict" ? "bg-[#F59E0B] text-[#0B0F0E]" : "text-[#9BB0A5] hover:text-[#F2F7F4]"
            }`}
          >
            Predict
          </button>
          <button
            type="button"
            onClick={() => setView("leaderboard")}
            className={`rounded-full px-3 py-1 transition ${
              view === "leaderboard"
                ? "bg-[#F59E0B] text-[#0B0F0E]"
                : "text-[#9BB0A5] hover:text-[#F2F7F4]"
            }`}
          >
            Board ({leaderboard.length})
          </button>
        </div>
      </div>

      {view === "predict" ? (
        <div className="mt-3.5 space-y-3">
          {target ? (
            <>
              <p className="text-xs text-[#9BB0A5]">
                Open:{" "}
                <strong className="text-[#F2F7F4]">
                  Inn {target.innings}, Over {target.over}
                </strong>{" "}
                · Exact <span className="font-semibold text-[#19C37D]">10 pts</span>, Adjacent{" "}
                <span className="font-semibold text-[#38BDF8]">3 pts</span>
              </p>

              <div className="grid grid-cols-3 gap-2">
                {BUCKETS.map((b) => (
                  <BucketTiltButton
                    key={b.id}
                    label={b.label}
                    hint={b.hint}
                    active={selectedBucket === b.id}
                    disabled={alreadyPredicted}
                    onClick={() => setSelectedBucket(b.id)}
                  />
                ))}
              </div>

              {alreadyPredicted ? (
                <div className="flex items-center gap-2 rounded-xl bg-[#19C37D]/12 px-3 py-2.5 text-xs font-medium text-[#4ADE80]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Locked for Innings {target.innings}, Over {target.over}.
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#F59E0B] py-2.5 text-xs font-bold text-[#0B0F0E] transition hover:bg-[#fbbf24] disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                  {user ? `Lock ${selectedBucket} runs` : "Sign in to predict"}
                </button>
              )}
            </>
          ) : (
            <div className="flex items-center gap-2 rounded-xl bg-[#18201D] px-3 py-3 text-xs text-[#9BB0A5]">
              <Lock className="h-4 w-4 shrink-0 text-[#6C8076]" aria-hidden="true" />
              Final over in progress — next match opens immediately after.
            </div>
          )}

          {feedback && (
            <p
              role={feedback.type === "err" ? "alert" : "status"}
              className={`rounded-xl px-3 py-2 text-xs font-medium ${
                feedback.type === "ok"
                  ? "bg-[#19C37D]/12 text-[#4ADE80]"
                  : "bg-[#F04438]/12 text-[#FCA5A5]"
              }`}
            >
              {feedback.text}
            </p>
          )}

          {predictions.length > 0 && (
            <div className="border-t border-[var(--line-subtle)] pt-3">
              <p className="mb-2 text-[11px] font-medium text-[#6C8076]">Your recent picks</p>
              <ul className="max-h-32 space-y-1.5 overflow-y-auto pr-1">
                {predictions.slice(0, 5).map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between rounded-lg bg-[#18201D] px-3 py-1.5 text-xs"
                  >
                    <span className="text-[#9BB0A5] tabular-nums">
                      Inn {p.innings} · Ov {p.over}{" "}
                      <strong className="text-[#F2F7F4]">{p.bucket}</strong>
                    </span>
                    {p.status === "pending" ? (
                      <span className="text-[11px] text-[#6C8076]">Pending</span>
                    ) : (
                      <span
                        className={`font-bold tabular-nums ${
                          p.pointsAwarded === 10
                            ? "text-[#19C37D]"
                            : p.pointsAwarded === 3
                            ? "text-[#38BDF8]"
                            : "text-[#6C8076]"
                        }`}
                      >
                        +{p.pointsAwarded} ({p.actualRuns}r)
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-3.5">
          {leaderboard.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#6C8076]">
              No predictions yet — claim the top spot!
            </p>
          ) : (
            <ul className="divide-y divide-[var(--line-subtle)]">
              {leaderboard.slice(0, 8).map((row) => (
                <li key={row.userId} className="flex items-center justify-between py-2.5 text-xs">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-extrabold tabular-nums ${
                        row.rank === 1
                          ? "bg-[#F59E0B] text-[#0B0F0E]"
                          : "bg-[#18201D] text-[#9BB0A5]"
                      }`}
                    >
                      {row.rank}
                    </span>
                    <span className="truncate font-semibold text-[#F2F7F4]">{row.name}</span>
                  </div>
                  <div className="flex items-center gap-3 tabular-nums">
                    <span className="text-[11px] text-[#6C8076]">{row.exactHits} exact</span>
                    <span className="font-bold text-[#19C37D]">{row.points} pts</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
