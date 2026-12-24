import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { useReducedMotion } from "../hooks/useReducedMotion";

gsap.registerPlugin(useGSAP);

interface IntroSplashProps {
  onComplete: () => void;
}

/**
 * Crisp 1.8s broadcast-style opening sting featuring a realistic, faceless
 * athletic batter silhouette hitting a lofted six — plays above the already-hydrating
 * live match UI and never delays mobile data loading.
 */
export function IntroSplash({ onComplete }: IntroSplashProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();

  useGSAP(
    () => {
      if (reducedMotion) {
        onComplete();
        return;
      }

      const tl = gsap.timeline({ onComplete });

      gsap.set(".sting-emblem", {
        scale: 1.08,
        opacity: 0,
        clipPath: "inset(0% 100% 0% 0%)",
      });
      gsap.set(".sting-sheen", { xPercent: -120, opacity: 0.7 });
      gsap.set(".sting-six", { scale: 0.6, opacity: 0 });
      gsap.set(".sting-brand", { y: 16, opacity: 0 });

      // Broadcast sweep-reveal of the realistic batter emblem
      tl.to(".sting-emblem", {
        opacity: 1,
        scale: 1,
        clipPath: "inset(0% 0% 0% 0%)",
        duration: 0.58,
        ease: "power3.out",
      })
        // Crisp light sheen gliding across the follow-through
        .to(
          ".sting-sheen",
          { xPercent: 140, duration: 0.55, ease: "power2.inOut" },
          0.32
        )
        // Subtle cinematic push-in for alive motion feel
        .to(
          ".sting-emblem",
          { scale: 1.045, duration: 0.85, ease: "power1.out" },
          0.52
        )
        // SIX badge & Krikbuzz Live wordmark lock in
        .to(
          ".sting-six",
          { scale: 1, opacity: 1, duration: 0.28, ease: "back.out(2.2)" },
          0.55
        )
        .to(
          ".sting-brand",
          { y: 0, opacity: 1, duration: 0.32, ease: "power3.out" },
          0.65
        )
        // Smooth exit straight into the live scoreboard
        .to(
          containerRef.current,
          { opacity: 0, duration: 0.38, ease: "power2.inOut" },
          1.45
        );
    },
    { scope: containerRef, dependencies: [reducedMotion] }
  );

  if (reducedMotion) return null;

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-label="Krikbuzz Live opening animation"
      onClick={onComplete}
      className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-[#044A39] px-6"
    >
      <div className="relative w-full max-w-xl overflow-hidden rounded-2xl">
        <img
          src="/intro-batter.jpg"
          alt=""
          aria-hidden="true"
          className="sting-emblem block h-auto w-full select-none object-contain will-change-transform"
        />

        {/* Subtle diagonal broadcast light sheen */}
        <div
          aria-hidden="true"
          className="sting-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/18 to-transparent"
        />

        <span className="sting-six absolute right-5 top-5 rounded-full bg-[#D97706] px-3.5 py-1 font-display text-lg font-extrabold tracking-wider text-white shadow-lg">
          6!
        </span>
      </div>

      <div className="sting-brand mt-3 text-center">
        <div className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
          Krikbuzz <span className="text-[#A7F3D0]">Live</span>
        </div>
        <p className="mt-1 text-xs font-medium text-white/80">
          Real-time match centre · Tap anywhere to skip
        </p>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onComplete();
        }}
        className="absolute right-5 top-5 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
      >
        Skip
      </button>
    </div>
  );
}
