import type { ShotVector } from "../lib/shotMap";

interface WagonWheel2DProps {
  shots: ShotVector[];
}

export function WagonWheel2D({ shots }: WagonWheel2DProps) {
  const cx = 160;
  const cy = 140;
  const radius = 112;

  return (
    <div className="flex h-full w-full items-center justify-center rounded-xl bg-[#0D1311] p-2">
      <svg
        viewBox="0 0 320 280"
        className="h-full w-full max-w-[360px]"
        role="img"
        aria-label={`2D Wagon Wheel showing ${shots.length} recent deliveries`}
      >
        {/* Outfield turf */}
        <circle cx={cx} cy={cy} r={radius} fill="#11221B" stroke="#19C37D" strokeOpacity="0.45" strokeWidth="2" />
        {/* Outer sixes ring */}
        <circle cx={cx} cy={cy} r={radius + 14} fill="none" stroke="#F59E0B" strokeOpacity="0.18" strokeDasharray="4 6" strokeWidth="1" />
        {/* 30-yard circle */}
        <circle cx={cx} cy={cy} r={radius * 0.52} fill="none" stroke="#9BB0A5" strokeOpacity="0.28" strokeDasharray="4 4" strokeWidth="1.2" />
        {/* Central pitch strip */}
        <rect x={cx - 6} y={cy - 18} width="12" height="36" rx="2" fill="#C9B28B" fillOpacity="0.65" />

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
                strokeWidth={isLatest ? 2.8 : shot.eventType === "6" || shot.eventType === "4" ? 2 : 1.3}
                strokeOpacity={isLatest ? 1 : 0.7}
                strokeLinecap="round"
              >
                <title>
                  Over {shot.overLabel} · {shot.batter}: {shot.eventType}
                </title>
              </line>
              <circle
                cx={x2}
                cy={y2}
                r={isLatest ? 4.5 : shot.eventType === "6" || shot.eventType === "4" || shot.eventType === "wicket" ? 3.2 : 2.2}
                fill={shot.color}
              />
            </g>
          );
        })}

        {/* Origin dot (batter) */}
        <circle cx={cx} cy={cy} r="3.5" fill="#F2F7F4" />
      </svg>
    </div>
  );
}
