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
  const tiltRef = useTilt3D<HTMLButtonElement>(5.5);
  return (
    <button
      ref={tiltRef}
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`rounded-xl px-2 py-2.5 text-center transition disabled:opacity-45 ${
        active
          ? "border-2 border-[#007A5A] bg-[#E6F4EF] text-[#044A39]"
          : "border border-[#E3E8EC] bg-[#F4F6F8] text-[#111827] hover:border-[#CBD3DA]"
      }`}
    >
      <div className="font-display text-xl font-bold tabular-nums">{label}</div>
      <div className="text-[10px] font-medium text-[#6B7280]">{hint}</div>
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
      className="rounded-2xl border border-[#E3E8EC] bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="flex items-center justify-between gap-2 border-b border-[#E3E8EC] pb-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#111827]">
          <Trophy className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
          Over Predictions
        </div>
        <div className="flex rounded-full bg-[#F4F6F8] p-0.5 text-[11px] font-bold">
          <button
            type="button"
            onClick={() => setView("predict")}
            className={`rounded-full px-3 py-1 transition ${
              view === "predict" ? "bg-[#044A39] text-white" : "text-[#4B5563] hover:text-[#111827]"
            }`}
          >
            Predict
          </button>
          <button
            type="button"
            onClick={() => setView("leaderboard")}
            className={`rounded-full px-3 py-1 transition ${
              view === "leaderboard"
                ? "bg-[#044A39] text-white"
                : "text-[#4B5563] hover:text-[#111827]"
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
              <p className="text-xs text-[#4B5563]">
                Open:{" "}
                <strong className="text-[#111827]">
                  Inn {target.innings}, Over {target.over}
                </strong>{" "}
                · Exact <span className="font-semibold text-[#007A5A]">10 pts</span>, Adjacent{" "}
                <span className="font-semibold text-[#1D4ED8]">3 pts</span>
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
                <div className="flex items-center gap-2 rounded-xl bg-[#E6F4EF] px-3 py-2.5 text-xs font-semibold text-[#044A39]">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#007A5A]" aria-hidden="true" />
                  Locked for Innings {target.innings}, Over {target.over}.
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#007A5A] py-2.5 text-xs font-bold text-white transition hover:bg-[#00664B] disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                  {user ? `Lock ${selectedBucket} runs` : "Sign in to predict"}
                </button>
              )}
            </>
          ) : (
            <div className="flex items-center gap-2 rounded-xl bg-[#F4F6F8] px-3 py-3 text-xs text-[#4B5563]">
              <Lock className="h-4 w-4 shrink-0 text-[#6B7280]" aria-hidden="true" />
              Final over in progress — next match opens immediately after.
            </div>
          )}

          {feedback && (
            <p
              role={feedback.type === "err" ? "alert" : "status"}
              className={`rounded-xl px-3 py-2 text-xs font-medium ${
                feedback.type === "ok"
                  ? "bg-[#E6F4EF] text-[#044A39]"
                  : "bg-[#FEF2F2] text-[#991B1B]"
              }`}
            >
              {feedback.text}
            </p>
          )}

          {predictions.length > 0 && (
            <div className="border-t border-[#E3E8EC] pt-3">
              <p className="mb-2 text-[11px] font-semibold text-[#6B7280]">Your recent picks</p>
              <ul className="max-h-32 space-y-1.5 overflow-y-auto pr-1">
                {predictions.slice(0, 5).map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between rounded-lg bg-[#F4F6F8] px-3 py-1.5 text-xs"
                  >
                    <span className="text-[#4B5563] tabular-nums">
                      Inn {p.innings} · Ov {p.over}{" "}
                      <strong className="text-[#111827]">{p.bucket}</strong>
                    </span>
                    {p.status === "pending" ? (
                      <span className="text-[11px] text-[#6B7280]">Pending</span>
                    ) : (
                      <span
                        className={`font-bold tabular-nums ${
                          p.pointsAwarded === 10
                            ? "text-[#007A5A]"
                            : p.pointsAwarded === 3
                            ? "text-[#1D4ED8]"
                            : "text-[#6B7280]"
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
            <p className="py-6 text-center text-xs text-[#6B7280]">
              No predictions yet — claim the top spot!
            </p>
          ) : (
            <ul className="divide-y divide-[#E3E8EC]">
              {leaderboard.slice(0, 8).map((row) => (
                <li key={row.userId} className="flex items-center justify-between py-2.5 text-xs">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-extrabold tabular-nums ${
                        row.rank === 1
                          ? "bg-[#D97706] text-white"
                          : "bg-[#EEF1F4] text-[#4B5563]"
                      }`}
                    >
                      {row.rank}
                    </span>
                    <span className="truncate font-semibold text-[#111827]">{row.name}</span>
                  </div>
                  <div className="flex items-center gap-3 tabular-nums">
                    <span className="text-[11px] text-[#6B7280]">{row.exactHits} exact</span>
                    <span className="font-bold text-[#007A5A]">{row.points} pts</span>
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
