import { useEffect } from "react";
import { X } from "lucide-react";
import type { BallMessage } from "../types";
import { computePlayerStats, getPlayerMeta } from "../lib/players";
import { TeamFlag } from "./TeamFlag";

interface PlayerModalProps {
  playerName: string | null;
  balls: BallMessage[];
  onClose: () => void;
}

function getInitials(name: string) {
  return name
    .replace(/\./g, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
}

export function PlayerModal({ playerName, balls, onClose }: PlayerModalProps) {
  useEffect(() => {
    if (!playerName) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [playerName, onClose]);

  if (!playerName) return null;

  const meta = getPlayerMeta(playerName);
  const stats = computePlayerStats(playerName, balls);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#111827]/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="player-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-t-2xl border border-[#E3E8EC] bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top club banner */}
        <div className="relative bg-[#044A39] px-5 pb-5 pt-4 text-white">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close player details"
            className="absolute right-4 top-4 rounded-full bg-white/12 p-1.5 text-white transition hover:bg-white/25"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-white/80 bg-white/15 font-display text-2xl font-extrabold text-white">
              {getInitials(meta.name)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <TeamFlag code={meta.team} size="sm" />
                <span className="text-xs font-bold uppercase tracking-wider text-[#A7F3D0]">
                  {meta.team}
                </span>
              </div>
              <h2
                id="player-modal-title"
                className="mt-1 truncate font-display text-3xl font-extrabold leading-none text-white"
              >
                {meta.name}
              </h2>
              <p className="mt-1 text-xs text-white/80">{meta.role}</p>
            </div>
          </div>
        </div>

        <div className="space-y-4 p-5">
          {/* Player Info */}
          <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F4F6F8] p-3 text-xs">
            <div>
              <p className="text-[11px] font-medium text-[#6B7280]">Batting style</p>
              <p className="mt-0.5 font-semibold text-[#111827]">{meta.battingStyle}</p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#6B7280]">Bowling style</p>
              <p className="mt-0.5 font-semibold text-[#111827]">{meta.bowlingStyle}</p>
            </div>
          </div>

          {/* Live Batting Stats (computed from stored balls) */}
          <div>
            <h3 className="mb-2 text-xs font-bold text-[#111827]">
              Current match · Batting
            </h3>
            <div className="grid grid-cols-5 gap-2 rounded-xl border border-[#E3E8EC] p-3 text-center">
              <div>
                <p className="font-display text-xl font-extrabold text-[#111827] tabular-nums">
                  {stats.runs}
                </p>
                <p className="text-[10px] font-medium text-[#6B7280]">Runs</p>
              </div>
              <div>
                <p className="font-display text-xl font-extrabold text-[#111827] tabular-nums">
                  {stats.balls}
                </p>
                <p className="text-[10px] font-medium text-[#6B7280]">Balls</p>
              </div>
              <div>
                <p className="font-display text-xl font-extrabold text-[#1D4ED8] tabular-nums">
                  {stats.fours}
                </p>
                <p className="text-[10px] font-medium text-[#6B7280]">4s</p>
              </div>
              <div>
                <p className="font-display text-xl font-extrabold text-[#D97706] tabular-nums">
                  {stats.sixes}
                </p>
                <p className="text-[10px] font-medium text-[#6B7280]">6s</p>
              </div>
              <div>
                <p className="font-display text-xl font-extrabold text-[#007A5A] tabular-nums">
                  {stats.strikeRate}
                </p>
                <p className="text-[10px] font-medium text-[#6B7280]">SR</p>
              </div>
            </div>
          </div>

          {/* Live Bowling Stats (computed from stored balls) */}
          <div>
            <h3 className="mb-2 text-xs font-bold text-[#111827]">
              Current match · Bowling
            </h3>
            <div className="grid grid-cols-4 gap-2 rounded-xl border border-[#E3E8EC] p-3 text-center">
              <div>
                <p className="font-display text-xl font-extrabold text-[#111827] tabular-nums">
                  {stats.oversBowled}
                </p>
                <p className="text-[10px] font-medium text-[#6B7280]">Overs</p>
              </div>
              <div>
                <p className="font-display text-xl font-extrabold text-[#111827] tabular-nums">
                  {stats.runsConceded}
                </p>
                <p className="text-[10px] font-medium text-[#6B7280]">Runs</p>
              </div>
              <div>
                <p className="font-display text-xl font-extrabold text-[#DC2626] tabular-nums">
                  {stats.wickets}
                </p>
                <p className="text-[10px] font-medium text-[#6B7280]">Wkts</p>
              </div>
              <div>
                <p className="font-display text-xl font-extrabold text-[#007A5A] tabular-nums">
                  {stats.economy}
                </p>
                <p className="text-[10px] font-medium text-[#6B7280]">Econ</p>
              </div>
            </div>
          </div>

          <p className="text-center text-[11px] text-[#6B7280]">
            Stats calculated live from the {balls.length} recent stored deliveries in this view.
          </p>
        </div>
      </div>
    </div>
  );
}
