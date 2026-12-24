import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Loader2, Lock, Trophy } from "lucide-react";
import { getLeaderboard, getMyPredictions, submitPrediction } from "../lib/api";
import type { LeaderboardRow, Match, Prediction, PredictionBucket, User } from "../types";

interface PredictionsPanelProps {
  match: Match | null;
  lastSeq: number;
  user: User | null;
  token: string | null;
  onRequireAuth: () => void;
}

const BUCKETS: { id: PredictionBucket; label: string; hint: string }[] = [
  { id: "0-5", label: "0–5", hint: "Tight over" },
  { id: "6-10", label: "6–10", hint: "Steady" },
  { id: "11+", label: "11+", hint: "Big over" },
];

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
        text: `Locked in "${selectedBucket}" for Innings ${target.innings}, Over ${target.over}!`,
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
      className="rounded-2xl border border-slate-800/90 bg-[#0f1624]/90 p-4 shadow-lg"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Trophy className="h-4 w-4 text-amber-400" aria-hidden="true" />
          Over Predictions
        </div>
        <div className="flex rounded-lg border border-slate-800 bg-slate-900 p-0.5 text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => setView("predict")}
            className={`rounded-md px-2.5 py-1 transition ${
              view === "predict" ? "bg-amber-400 text-slate-950" : "text-slate-400 hover:text-white"
            }`}
          >
            Predict
          </button>
          <button
            type="button"
            onClick={() => setView("leaderboard")}
            className={`rounded-md px-2.5 py-1 transition ${
              view === "leaderboard" ? "bg-amber-400 text-slate-950" : "text-slate-400 hover:text-white"
            }`}
          >
            Board ({leaderboard.length})
          </button>
        </div>
      </div>

      {view === "predict" ? (
        <div className="mt-3 space-y-3">
          {target ? (
            <>
              <p className="text-xs text-slate-400">
                Next open over:{" "}
                <strong className="text-slate-200">
                  Innings {target.innings}, Over {target.over}
                </strong>{" "}
                · Exact = <span className="text-emerald-400">10 pts</span>, Adjacent ={" "}
                <span className="text-sky-400">3 pts</span>
              </p>

              <div className="grid grid-cols-3 gap-2">
                {BUCKETS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    disabled={alreadyPredicted}
                    onClick={() => setSelectedBucket(b.id)}
                    className={`rounded-xl border px-2 py-2.5 text-center transition disabled:opacity-50 ${
                      selectedBucket === b.id
                        ? "border-amber-400 bg-amber-400/15 text-amber-200"
                        : "border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700"
                    }`}
                  >
                    <div className="text-sm font-bold tabular-nums">{b.label}</div>
                    <div className="text-[10px] text-slate-400">{b.hint}</div>
                  </button>
                ))}
              </div>

              {alreadyPredicted ? (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Prediction submitted for Innings {target.innings}, Over {target.over}.
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-400 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300 disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                  {user
                    ? `Predict ${selectedBucket} runs`
                    : "Sign in to lock prediction"}
                </button>
              )}
            </>
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2.5 text-xs text-slate-400">
              <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
              Final over in progress — next match opens right after this!
            </div>
          )}

          {feedback && (
            <p
              role={feedback.type === "err" ? "alert" : "status"}
              className={`rounded-lg border px-3 py-2 text-xs ${
                feedback.type === "ok"
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border-rose-500/40 bg-rose-500/10 text-rose-300"
              }`}
            >
              {feedback.text}
            </p>
          )}

          {predictions.length > 0 && (
            <div className="border-t border-slate-800/80 pt-2.5">
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Your recent picks
              </p>
              <ul className="max-h-32 space-y-1.5 overflow-y-auto pr-1">
                {predictions.slice(0, 5).map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between rounded-lg bg-slate-900/70 px-2.5 py-1.5 text-xs"
                  >
                    <span className="text-slate-300 tabular-nums">
                      Inn {p.innings} · Ov {p.over} → <strong>{p.bucket}</strong>
                    </span>
                    {p.status === "pending" ? (
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                        Pending
                      </span>
                    ) : (
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          p.pointsAwarded === 10
                            ? "bg-emerald-500/20 text-emerald-300"
                            : p.pointsAwarded === 3
                            ? "bg-sky-500/20 text-sky-300"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        +{p.pointsAwarded} pts ({p.actualRuns}r)
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-3">
          {leaderboard.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-800 p-4 text-center text-xs text-slate-500">
              No predictions yet — be the first on the board!
            </p>
          ) : (
            <ul className="space-y-1.5">
              {leaderboard.slice(0, 8).map((row) => (
                <li
                  key={row.userId}
                  className="flex items-center justify-between rounded-lg bg-slate-900/75 px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                        row.rank === 1
                          ? "bg-amber-400 text-slate-950"
                          : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      {row.rank}
                    </span>
                    <span className="truncate font-medium text-slate-200">{row.name}</span>
                  </div>
                  <div className="flex items-center gap-2 tabular-nums">
                    <span className="text-[10px] text-slate-500">{row.exactHits} exact</span>
                    <span className="font-bold text-emerald-400">{row.points} pts</span>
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
