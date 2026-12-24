import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { useReducedMotion } from "../hooks/useReducedMotion";

gsap.registerPlugin(useGSAP);

interface IntroSplashProps {
  onComplete: () => void;
}

/**
 * Brief, skippable opening splash with an original stylized cricket batter
 * hitting a six — runs above the already-hydrating live match UI.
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

      const tl = gsap.timeline({
        onComplete,
      });

      // Prep states (compositor transforms & opacity only)
      gsap.set(".splash-batter", { transformOrigin: "78% 72%", rotation: -22, scale: 0.94, opacity: 0 });
      gsap.set(".splash-bat", { transformOrigin: "20% 80%", rotation: -52 });
      gsap.set(".splash-ball", { x: 0, y: 0, scale: 0.9, opacity: 0 });
      gsap.set(".splash-arc", { strokeDasharray: 560, strokeDashoffset: 560, opacity: 0 });
      gsap.set(".splash-impact", { scale: 0.2, opacity: 0, transformOrigin: "50% 50%" });
      gsap.set(".splash-brand", { y: 18, opacity: 0 });
      gsap.set(".splash-six-tag", { scale: 0.7, opacity: 0 });

      tl.to(".splash-batter", { opacity: 1, scale: 1, rotation: 0, duration: 0.28, ease: "power3.out" })
        // Explosive follow-through swing
        .to(".splash-bat", { rotation: 38, duration: 0.24, ease: "power4.out" }, 0.24)
        .to(".splash-batter", { rotation: 6, duration: 0.24, ease: "power3.out" }, 0.24)
        // Impact flash ring at contact
        .to(".splash-impact", { scale: 2.2, opacity: 0.9, duration: 0.22, ease: "power2.out" }, 0.34)
        .to(".splash-impact", { opacity: 0, duration: 0.25, ease: "power2.in" }, 0.48)
        // Ball trail arc soaring into the night sky
        .to(".splash-arc", { opacity: 1, strokeDashoffset: 0, duration: 0.62, ease: "power3.out" }, 0.34)
        .to(
          ".splash-ball",
          { opacity: 1, x: 315, y: -165, scale: 1.15, duration: 0.62, ease: "power2.out" },
          0.34
        )
        // SIX! callout & brand wordmark
        .to(".splash-six-tag", { scale: 1, opacity: 1, duration: 0.28, ease: "back.out(2)" }, 0.46)
        .to(".splash-brand", { y: 0, opacity: 1, duration: 0.32, ease: "power3.out" }, 0.56)
        // Clean fade reveal into live scoreboard
        .to(containerRef.current, { opacity: 0, duration: 0.38, ease: "power2.inOut" }, 1.28);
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
      className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-[#0B0F0E] px-6"
    >
      {/* Subtle stadium pitch horizon line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-[26%] h-px bg-gradient-to-r from-transparent via-[#19C37D]/35 to-transparent"
      />

      {/* Original stylized batter hitting a six (crisp geometric vector) */}
      <div className="relative w-full max-w-lg">
        <svg
          viewBox="0 0 520 260"
          className="h-auto w-full overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="sixTrail" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#19C37D" stopOpacity="0.1" />
              <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#FDE68A" stopOpacity="1" />
            </linearGradient>
          </defs>

          {/* Ground arc */}
          <ellipse cx="260" cy="222" rx="220" ry="18" fill="rgba(25,195,125,0.08)" />

          {/* Stumps behind batter */}
          <g transform="translate(86, 152)" stroke="#9BB0A5" strokeWidth="3.5" strokeLinecap="round">
            <line x1="0" y1="0" x2="0" y2="66" />
            <line x1="10" y1="0" x2="10" y2="66" />
            <line x1="20" y1="0" x2="20" y2="66" />
            <line x1="-2" y1="-2" x2="10" y2="-2" stroke="#F59E0B" strokeWidth="3" />
            <line x1="10" y1="-2" x2="22" y2="-2" stroke="#F59E0B" strokeWidth="3" />
          </g>

          {/* Stylized dynamic batter silhouette (original geometric art) */}
          <g className="splash-batter" transform="translate(115, 76)">
            {/* Back leg */}
            <path d="M22 86 L4 142" stroke="#F2F7F4" strokeWidth="14" strokeLinecap="round" />
            {/* Front leg lunging forward */}
            <path d="M36 88 L66 138" stroke="#19C37D" strokeWidth="15" strokeLinecap="round" />
            {/* Pads highlight */}
            <path d="M54 114 L67 137" stroke="#F2F7F4" strokeWidth="10" strokeLinecap="round" />
            {/* Torso leaning into lofted drive */}
            <path d="M18 42 L42 90" stroke="#F2F7F4" strokeWidth="22" strokeLinecap="round" />
            {/* Helmet */}
            <circle cx="20" cy="20" r="14" fill="#19C37D" />
            <path d="M22 18 L40 21" stroke="#F2F7F4" strokeWidth="3.5" strokeLinecap="round" />
            {/* Arms + Bat follow-through */}
            <g className="splash-bat">
              <path d="M34 46 L68 38" stroke="#F2F7F4" strokeWidth="9" strokeLinecap="round" />
              <rect
                x="62"
                y="18"
                width="13"
                height="62"
                rx="4"
                transform="rotate(-38 68 48)"
                fill="#F59E0B"
              />
            </g>
          </g>

          {/* Impact ring at sweet spot */}
          <circle
            className="splash-impact"
            cx="195"
            cy="148"
            r="16"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="3.5"
          />

          {/* Lofted six trajectory arc */}
          <path
            className="splash-arc"
            d="M195 148 Q 305 18 492 22"
            fill="none"
            stroke="url(#sixTrail)"
            strokeWidth="4.5"
            strokeLinecap="round"
          />

          {/* Glowing cricket ball */}
          <g className="splash-ball" transform="translate(182, 184)">
            <circle cx="0" cy="0" r="9.5" fill="#F04438" />
            <path d="M-7 -3 Q 0 1 7 -3" fill="none" stroke="#FDE68A" strokeWidth="1.6" />
          </g>
        </svg>

        {/* SIX badge floating near arc apex */}
        <span className="splash-six-tag absolute right-6 top-2 rounded-full bg-[#F59E0B] px-3.5 py-1 font-display text-lg font-extrabold tracking-wider text-[#0B0F0E]">
          6!
        </span>
      </div>

      {/* Brand lockup */}
      <div className="splash-brand mt-4 text-center">
        <div className="font-display text-4xl font-extrabold tracking-tight text-[#F2F7F4] sm:text-5xl">
          Krikbuzz <span className="text-[#19C37D]">Live</span>
        </div>
        <p className="mt-1 text-xs font-medium text-[#9BB0A5]">
          Real-time match centre · Tap anywhere to skip
        </p>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onComplete();
        }}
        className="absolute right-5 top-5 rounded-full border border-[var(--line-strong)] bg-[#121816] px-3.5 py-1.5 text-xs font-semibold text-[#F2F7F4] transition hover:bg-[#18201D]"
      >
        Skip
      </button>
    </div>
  );
}
