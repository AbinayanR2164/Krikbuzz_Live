import { Component, lazy, Suspense, useMemo, useState, type ReactNode } from "react";
import { Box, Layers } from "lucide-react";
import type { BallMessage } from "../types";
import { ballToShotVector } from "../lib/shotMap";
import { detectWebGL, useReducedMotion } from "../hooks/useReducedMotion";
import { WagonWheel2D } from "./WagonWheel2D";

const WagonWheel3D = lazy(() => import("./WagonWheel3D"));

class WebGLErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

interface WagonWheelSectionProps {
  balls: BallMessage[];
}

const LEGEND = [
  { label: "6", color: "bg-[#D97706]" },
  { label: "4", color: "bg-[#1D4ED8]" },
  { label: "W", color: "bg-[#DC2626]" },
  { label: "1-3", color: "bg-[#007A5A]" },
];

export function WagonWheelSection({ balls }: WagonWheelSectionProps) {
  const reducedMotion = useReducedMotion();
  const webglSupported = useMemo(() => detectWebGL(), []);
  const [mode, setMode] = useState<"2d" | "3d">("2d");

  const shots = useMemo(() => {
    const recent = balls.slice(0, 18).reverse();
    return recent.map(ballToShotVector);
  }, [balls]);

  const canUse3D = webglSupported && !reducedMotion;

  return (
    <section
      aria-label="Shot map and 3D wagon wheel"
      className="rounded-2xl border border-[#E3E8EC] bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E3E8EC] pb-3">
        <div className="flex items-center gap-2">
          <Box className="h-4 w-4 text-[#044A39]" aria-hidden="true" />
          <h2 className="text-sm font-bold text-[#111827]">Shot Wagon Wheel</h2>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 sm:flex">
            {LEGEND.map((item) => (
              <span key={item.label} className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#4B5563]">
                <span className={`h-2 w-2 rounded-full ${item.color}`} aria-hidden="true" />
                {item.label}
              </span>
            ))}
          </div>

          <div className="flex rounded-full bg-[#F4F6F8] p-0.5 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setMode("2d")}
              className={`rounded-full px-3 py-1 transition ${
                mode === "2d" ? "bg-[#044A39] text-white" : "text-[#4B5563] hover:text-[#111827]"
              }`}
            >
              2D Map
            </button>
            <button
              type="button"
              disabled={!canUse3D}
              title={
                canUse3D
                  ? "Open interactive 3D stadium wagon wheel"
                  : "3D view unavailable on this device or with reduced motion enabled"
              }
              onClick={() => setMode("3d")}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition disabled:opacity-40 ${
                mode === "3d" ? "bg-[#044A39] text-white" : "text-[#4B5563] hover:text-[#111827]"
              }`}
            >
              <Layers className="h-3 w-3" aria-hidden="true" />
              3D View
            </button>
          </div>
        </div>
      </div>

      <div className="mt-3 h-[300px] w-full sm:h-[320px]">
        {mode === "3d" && canUse3D ? (
          <WebGLErrorBoundary fallback={<WagonWheel2D shots={shots} />}>
            <Suspense
              fallback={
                <div className="flex h-full w-full items-center justify-center rounded-xl bg-[#165136] text-xs font-medium text-white">
                  Loading 3D stadium view…
                </div>
              }
            >
              <WagonWheel3D shots={shots} />
            </Suspense>
          </WebGLErrorBoundary>
        ) : (
          <WagonWheel2D shots={shots} />
        )}
      </div>

      <p className="mt-2.5 text-[11px] text-[#6B7280]">
        {mode === "3d" && canUse3D
          ? "Drag to orbit around the pitch · Scroll or pinch to zoom."
          : `Showing last ${shots.length} deliveries (2D instant view · toggle 3D View for WebGL arcs).`}
      </p>
    </section>
  );
}
