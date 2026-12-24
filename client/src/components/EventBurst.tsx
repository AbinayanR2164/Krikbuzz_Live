import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import type { BallMessage } from "../types";
import { useReducedMotion } from "../hooks/useReducedMotion";

interface EventBurstProps {
  latestBall: BallMessage | null;
}

type BurstKind = "4" | "6" | "wicket";

const BURST_META: Record<BurstKind, { label: string; bg: string; text: string }> = {
  "4": { label: "FOUR!", bg: "bg-[#1D4ED8]", text: "text-white" },
  "6": { label: "SIX!", bg: "bg-[#D97706]", text: "text-white" },
  wicket: { label: "WICKET!", bg: "bg-[#DC2626]", text: "text-white" },
};

export function EventBurst({ latestBall }: EventBurstProps) {
  const reducedMotion = useReducedMotion();
  const seenSeqRef = useRef<number>(0);
  const bannerRef = useRef<HTMLDivElement | null>(null);
  const [active, setActive] = useState<{ kind: BurstKind; batter: string; seq: number } | null>(null);

  useEffect(() => {
    if (!latestBall) return;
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
      const tl = gsap.timeline({ onComplete: () => setActive(null) });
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
      className="pointer-events-none fixed left-1/2 top-16 z-40 -translate-x-1/2"
    >
      <div
        ref={bannerRef}
        className={`flex items-center gap-3 rounded-full px-5 py-2 shadow-xl ${meta.bg} ${meta.text}`}
      >
        <span className="font-display text-2xl font-extrabold tracking-wide leading-none">
          {meta.label}
        </span>
        <span className="text-xs font-bold opacity-90">{active.batter}</span>
      </div>
    </div>
  );
}
