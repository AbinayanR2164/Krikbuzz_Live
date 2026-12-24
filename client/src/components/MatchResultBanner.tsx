import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Trophy, X } from "lucide-react";
import type { BallMessage, InningsSummary, Match } from "../types";
import { TeamFlag } from "./TeamFlag";
import { useReducedMotion } from "../hooks/useReducedMotion";

interface MatchResultBannerProps {
  latestBall: BallMessage | null;
  match: Match | null;
  summaries: InningsSummary[];
}

interface ResultInfo {
  seq: number;
  winner: string | null;
  headline: string;
  subline: string;
}

export function MatchResultBanner({ latestBall, match, summaries }: MatchResultBannerProps) {
  const reducedMotion = useReducedMotion();
  const prevInningsRef = useRef<number | null>(null);
  const seenSeqRef = useRef<number>(0);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [result, setResult] = useState<ResultInfo | null>(null);

  useEffect(() => {
    if (!latestBall || !match) return;
    if (seenSeqRef.current === 0) {
      seenSeqRef.current = latestBall.seq;
      prevInningsRef.current = latestBall.matchState?.innings ?? latestBall.innings;
      return;
    }
    if (latestBall.seq <= seenSeqRef.current) return;
    seenSeqRef.current = latestBall.seq;

    const nextInnings = latestBall.matchState?.innings ?? latestBall.innings;
    const endedMatch = latestBall.innings === 2 && nextInnings === 1;
    prevInningsRef.current = nextInnings;

    if (!endedMatch) return;

    const chasingTeam = match.teamB;
    const defendingTeam = match.teamA;
    const chasedRuns = latestBall.score.runs;
    const wicketsLost = latestBall.score.wickets;
    const target = match.target;

    let winner: string | null = null;
    let headline = "Match Complete!";
    let subline = `${chasingTeam} ${chasedRuns}/${wicketsLost} (${latestBall.score.overs} ov)`;

    if (target !== null) {
      if (chasedRuns >= target) {
        const wktsLeft = Math.max(1, 10 - wicketsLost);
        winner = chasingTeam;
        headline = `${chasingTeam} won by ${wktsLeft} ${wktsLeft === 1 ? "wicket" : "wickets"}!`;
        subline = `Chased ${target} in ${latestBall.score.overs} overs`;
      } else if (chasedRuns === target - 1) {
        headline = "Match Tied!";
        subline = `Both teams finished on ${chasedRuns}`;
      } else {
        const margin = target - 1 - chasedRuns;
        winner = defendingTeam;
        headline = `${defendingTeam} won by ${margin} ${margin === 1 ? "run" : "runs"}!`;
        subline = `Defended ${target - 1} · ${chasingTeam} ${chasedRuns}/${wicketsLost}`;
      }
    }

    setResult({ seq: latestBall.seq, winner, headline, subline });
  }, [latestBall, match]);

  useEffect(() => {
    if (!result) return;
    const autoClose = window.setTimeout(() => setResult(null), 5500);

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setResult(null);
    }
    window.addEventListener("keydown", onKeyDown);

    if (!reducedMotion && cardRef.current) {
      gsap.fromTo(
        cardRef.current,
        { y: 24, scale: 0.94, opacity: 0 },
        { y: 0, scale: 1, opacity: 1, duration: 0.35, ease: "back.out(1.8)" }
      );
    }

    return () => {
      window.clearTimeout(autoClose);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [result, reducedMotion]);

  if (!result) return null;

  const latestSummary = summaries[0];

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 left-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2 md:bottom-6"
    >
      <div
        ref={cardRef}
        className="relative overflow-hidden rounded-2xl border border-[#D97706]/40 bg-white p-4 shadow-2xl"
      >
        <div className="absolute inset-x-0 top-0 h-1 bg-[#D97706]" aria-hidden="true" />
        <button
          type="button"
          onClick={() => setResult(null)}
          aria-label="Close match result"
          className="absolute right-3 top-3 rounded-full p-1 text-[#6B7280] transition hover:bg-[#F4F6F8] hover:text-[#111827]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-3 pr-6">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FEF3C7] text-[#D97706]">
            {result.winner ? <TeamFlag code={result.winner} size="md" /> : <Trophy className="h-5 w-5" />}
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#B45309]">
              Final Result · New match starting
            </p>
            <h3 className="font-display text-2xl font-extrabold leading-tight text-[#111827]">
              {result.headline}
            </h3>
            <p className="text-xs font-medium text-[#4B5563]">{result.subline}</p>
          </div>
        </div>

        {latestSummary && latestSummary.innings === 2 && (
          <ul className="mt-3 space-y-1 border-t border-[#E3E8EC] pt-2.5 text-[11px] text-[#374151]">
            {latestSummary.highlights.slice(0, 3).map((line, i) => (
              <li key={i} className="flex gap-1.5">
                <span className="font-bold text-[#007A5A]">•</span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
