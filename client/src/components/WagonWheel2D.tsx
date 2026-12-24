import type { ShotVector } from "../lib/shotMap";

interface WagonWheel2DProps {
  shots: ShotVector[];
  fullscreen?: boolean;
}

export function WagonWheel2D({ shots, fullscreen = false }: WagonWheel2DProps) {
  const cx = 160;
  const cy = 140;
  const radius = 112;

  return (
    <div className="flex h-full w-full items-center justify-center rounded-xl bg-[#165136] p-2">
      <svg
        viewBox="0 0 320 280"
        className={`h-full w-full ${fullscreen ? "max-w-[780px]" : "max-w-[360px]"}`}
        role="img"
        aria-label={`2D Wagon Wheel showing ${shots.length} recent deliveries`}
      >
        {/* Outfield grass */}
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="#1E6B45"
          stroke="#FFFFFF"
          strokeOpacity="0.85"
          strokeWidth="2.2"
        />
        {/* 30-yard inner circle */}
        <circle
          cx={cx}
          cy={cy}
          r={radius * 0.52}
          fill="#247A50"
          stroke="#FFFFFF"
          strokeOpacity="0.55"
          strokeDasharray="4 4"
          strokeWidth="1.2"
        />
        {/* Central pitch strip */}
        <rect x={cx - 7} y={cy - 20} width="14" height="40" rx="2" fill="#E3CEAA" />
        {/* Crease marks */}
        <line x1={cx - 9} y1={cy - 14} x2={cx + 9} y2={cy - 14} stroke="#FFFFFF" strokeWidth="1" />
        <line x1={cx - 9} y1={cy + 14} x2={cx + 9} y2={cy + 14} stroke="#FFFFFF" strokeWidth="1" />

        {/* Shot vectors */}
        {shots.map((shot, i) => {
          const isLatest = i === shots.length - 1;
          const x2 = cx + Math.cos(shot.angleRad) * (radius * shot.distance);
          const y2 = cy + Math.sin(shot.angleRad) * (radius * shot.distance);
          return (
            <g key={shot.seq}>
              <line
                x1={cx}
                y1={cy}
                x2={x2}
                y2={y2}
                stroke={shot.color}
                strokeWidth={
                  isLatest ? 3 : shot.eventType === "6" || shot.eventType === "4" ? 2.2 : 1.4
                }
                strokeOpacity={isLatest ? 1 : 0.88}
                strokeLinecap="round"
              >
                <title>
                  Over {shot.overLabel} · {shot.batter}: {shot.eventType}
                </title>
              </line>
              <circle
                cx={x2}
                cy={y2}
                r={
                  isLatest
                    ? 4.6
                    : shot.eventType === "6" || shot.eventType === "4" || shot.eventType === "wicket"
                    ? 3.4
                    : 2.2
                }
                fill={shot.color}
              />
            </g>
          );
        })}

        {/* Batter origin */}
        <circle cx={cx} cy={cy} r="3.5" fill="#111827" stroke="#FFFFFF" strokeWidth="1" />
      </svg>
    </div>
  );
}
