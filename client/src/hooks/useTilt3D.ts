import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useReducedMotion } from "./useReducedMotion";

/**
 * Subtle GPU-composited 3D pointer tilt using GSAP quickTo.
 * Automatically disabled on touch devices and prefers-reduced-motion.
 */
export function useTilt3D<T extends HTMLElement>(maxDeg = 3.5) {
  const ref = useRef<T | null>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion) return;

    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!canHover) return;

    gsap.set(el, { transformPerspective: 900, transformStyle: "preserve-3d" });

    const rxTo = gsap.quickTo(el, "rotationX", { duration: 0.35, ease: "power3.out" });
    const ryTo = gsap.quickTo(el, "rotationY", { duration: 0.35, ease: "power3.out" });

    function onMove(e: PointerEvent) {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      rxTo(-py * maxDeg * 2);
      ryTo(px * maxDeg * 2);
    }

    function onLeave() {
      rxTo(0);
      ryTo(0);
    }

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);

    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      gsap.set(el, { clearProps: "transform" });
    };
  }, [maxDeg, reducedMotion]);

  return ref;
}
