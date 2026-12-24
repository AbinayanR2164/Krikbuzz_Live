import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import type { BallMessage } from "../types";
import { useReducedMotion } from "../hooks/useReducedMotion";

interface EventBurstProps {
  latestBall: BallMessage | null;
}

type BurstKind = "4" | "6" | "wicket";

const BURST_META: Record<BurstKind, { label: string; sub: string; bg: string; text: string }> = {
  "4": {
    label: "FOUR!",
    sub: "Boundary rope",
    bg: "bg-[#38BDF8]",
    text: "text-[#0B0F0E]",
  },
  "6": {
    label: "SIX!",
    sub: "Maximum over the ropes",
    bg: "bg-[#F59E0B]",
    text: "text-[#0B0F0E]",
  },
  wicket: {
    label: "WICKET!",
    sub: "Timber! Breakthrough",
    bg: "bg-[#F04438]",
    text: "text-white",
  },
};

/**
 * Event-triggered GSAP burst overlay for live 4 / 6 / WICKET deliveries.
 * Reserves zero layout height so CLS is strictly 0.
 */
export function EventBurst({ latestBall }: EventBurstProps) {
  const reducedMotion = useReducedMotion();
  const seenSeqRef = useRef<number>(0);
  const bannerRef = useRef<HTMLDivElement | null>(null);
  const [active, setActive] = useState<{ kind: BurstKind; batter: string; seq: number } | null>(null);

  useEffect(() => {
    if (!latestBall) return;
    // Skip very first hydrated ball so bursts only fire on real live arrivals
    if (seenSeqRef.current === 0) {
      seenSeqRef.current = latestBall.seq;
      return;
    }
    if (latestBall.seq <= seenSeqRef.current) return;
    seenSeqRef.current = latestBall.seq;

    if (
      latestBall.eventType === "4" ||
      latestBall.eventType === "6" ||
      latestBall.eventType === "wicket"
    ) {
      setActive({
        kind: latestBall.eventType,
        batter: latestBall.batter,
        seq: latestBall.seq,
      });
    }
  }, [latestBall]);

  useEffect(() => {
    if (!active || !bannerRef.current) return;
    if (reducedMotion) {
      const t = window.setTimeout(() => setActive(null), 1100);
      return () => window.clearTimeout(t);
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => setActive(null),
      });
      tl.fromTo(
        bannerRef.current,
        { y: -24, scale: 0.78, opacity: 0, rotation: active.kind === "6" ? -3 : 0 },
        { y: 0, scale: 1, opacity: 1, rotation: 0, duration: 0.3, ease: "back.out(2.2)" }
      ).to(bannerRef.current, {
        y: -14,
        scale: 0.94,
        opacity: 0,
        duration: 0.28,
        delay: 1.0,
        ease: "power2.in",
      });
    });

    return () => ctx.revert();
  }, [active, reducedMotion]);

  if (!active) return null;
  const meta = BURST_META[active.kind];

  return (
    <div
      aria-live="assertive"
      aria-atomic="true"
      className="pointer-events-none fixed left-1/2 top-18 z-40 -translate-x-1/2"
    >
      <div
        ref={bannerRef}
        className={`flex items-center gap-3 rounded-full px-5 py-2 shadow-2xl ${meta.bg} ${meta.text}`}
      >
        <span className="font-display text-2xl font-extrabold tracking-wide leading-none">
          {meta.label}
        </span>
        <span className="text-xs font-bold opacity-85">{active.batter}</span>
      </div>
    </div>
  );
}
