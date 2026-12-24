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

const CONFETTI_COLORS = [
  "#F59E0B", // gold
  "#19C37D", // emerald
  "#1D4ED8", // royal blue
  "#38BDF8", // sky
  "#DC2626", // crimson
  "#FDE68A", // glitter pale gold
  "#FFFFFF", // sparkle white
  "#A855F7", // party violet
];

interface ConfettiPiece {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  color: string;
  shape: "rect" | "circle";
  twinkle: number;
}

function ConfettiCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    function onResize() {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    }
    window.addEventListener("resize", onResize);

    const pieces: ConfettiPiece[] = Array.from({ length: 140 }, (_, i) => ({
      x: Math.random() * width,
      y: -Math.random() * height * 0.9 - 20,
      w: i % 5 === 0 ? 5 + Math.random() * 4 : 7 + Math.random() * 6,
      h: i % 5 === 0 ? 5 + Math.random() * 4 : 4 + Math.random() * 5,
      vx: (Math.random() - 0.5) * 2.4,
      vy: 2.2 + Math.random() * 3.2,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.16,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      shape: i % 4 === 0 ? "circle" : "rect",
      twinkle: Math.random() * Math.PI * 2,
    }));

    function draw() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      for (const p of pieces) {
        p.x += p.vx + Math.sin(p.y * 0.02) * 0.7;
        p.y += p.vy;
        p.rot += p.vr;
        p.twinkle += 0.12;

        if (p.y > height + 20) {
          p.y = -20;
          p.x = Math.random() * width;
        }
        if (p.x < -20) p.x = width + 20;
        if (p.x > width + 20) p.x = -20;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = 0.65 + Math.sin(p.twinkle) * 0.35;
        ctx.fillStyle = p.color;

        if (p.shape === "circle") {
          ctx.beginPath();
          ctx.arc(0, 0, p.w * 0.45, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(draw);
    }

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}

export function MatchResultBanner({ latestBall, match, summaries }: MatchResultBannerProps) {
  const reducedMotion = useReducedMotion();
  const seenSeqRef = useRef<number>(0);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [result, setResult] = useState<ResultInfo | null>(null);

  useEffect(() => {
    if (!latestBall || !match) return;
    if (seenSeqRef.current === 0) {
      seenSeqRef.current = latestBall.seq;
      return;
    }
    if (latestBall.seq <= seenSeqRef.current) return;
    seenSeqRef.current = latestBall.seq;

    const nextInnings = latestBall.matchState?.innings ?? latestBall.innings;
    const endedMatch = latestBall.innings === 2 && nextInnings === 1;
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
    const autoClose = window.setTimeout(() => setResult(null), 6000);

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setResult(null);
    }
    window.addEventListener("keydown", onKeyDown);

    if (!reducedMotion && cardRef.current) {
      gsap.fromTo(
        cardRef.current,
        { scale: 0.82, y: 24, opacity: 0 },
        { scale: 1, y: 0, opacity: 1, duration: 0.42, ease: "back.out(1.9)" }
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
      role="dialog"
      aria-modal="true"
      aria-label="Match result celebration"
      onClick={() => setResult(null)}
      className="fixed inset-0 z-50 flex cursor-pointer items-center justify-center bg-gradient-to-br from-[#044A39]/90 via-[#1D4ED8]/80 to-[#B45309]/85 p-4 backdrop-blur-xs"
    >
      {!reducedMotion && <ConfettiCanvas />}

      <div
        ref={cardRef}
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 w-full max-w-md cursor-default overflow-hidden rounded-3xl border-2 border-[#FDE68A] bg-white p-6 text-center shadow-2xl"
      >
        <button
          type="button"
          onClick={() => setResult(null)}
          aria-label="Close match result"
          className="absolute right-3.5 top-3.5 rounded-full bg-[#F4F6F8] p-1.5 text-[#4B5563] transition hover:bg-[#E3E8EC] hover:text-[#111827]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#FDE68A] via-[#F59E0B] to-[#D97706] shadow-lg">
          <Trophy className="h-8 w-8 text-white" aria-hidden="true" />
        </div>

        <p className="mt-3 text-xs font-extrabold uppercase tracking-widest text-[#B45309]">
          Full Time · Match Complete
        </p>

        <div className="mt-2 flex items-center justify-center gap-2.5">
          {result.winner && <TeamFlag code={result.winner} size="lg" />}
          <h2 className="font-display text-4xl font-extrabold leading-none text-[#111827]">
            {result.headline}
          </h2>
        </div>

        <p className="mt-1.5 text-sm font-semibold text-[#4B5563]">{result.subline}</p>

        {latestSummary && latestSummary.innings === 2 && (
          <ul className="mt-4 space-y-1.5 rounded-2xl bg-[#F4F6F8] p-3.5 text-left text-xs text-[#1F2937]">
            {latestSummary.highlights.slice(0, 3).map((line, i) => (
              <li key={i} className="flex gap-2">
                <span className="font-bold text-[#007A5A]">•</span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        )}

        <button
          type="button"
          onClick={() => setResult(null)}
          className="mt-5 w-full rounded-full bg-[#044A39] py-2.5 text-xs font-bold text-white transition hover:bg-[#007A5A]"
        >
          Watch next match live
        </button>
      </div>
    </div>
  );
}
