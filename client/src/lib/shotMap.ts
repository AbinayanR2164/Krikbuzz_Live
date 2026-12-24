import type { BallMessage } from "../types";

export interface ShotVector {
  seq: number;
  angleRad: number;
  distance: number; // normalized 0..1 of boundary radius
  height: number; // parabolic arc height (0..1)
  color: string;
  eventType: string;
  label: string;
  overLabel: string;
  batter: string;
}

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export function ballToShotVector(ball: BallMessage): ShotVector {
  const r1 = seededRandom(ball.seq);
  const r2 = seededRandom(ball.seq + 17);
  const angleRad = r1 * Math.PI * 2;

  let distance = 0.28 + r2 * 0.28;
  let height = 0.14;
  let color = "#A7F3D0"; // light mint on rich green turf

  switch (ball.eventType) {
    case "6":
      distance = 1.05 + r2 * 0.12;
      height = 0.92;
      color = "#FBBF24"; // broadcast gold
      break;
    case "4":
      distance = 0.92 + r2 * 0.08;
      height = 0.34;
      color = "#60A5FA"; // broadcast sky-blue
      break;
    case "wicket":
      distance = 0.16 + r2 * 0.14;
      height = 0.28;
      color = "#F87171"; // crisp crimson
      break;
    case "dot":
      distance = 0.18 + r2 * 0.16;
      height = 0.08;
      color = "#D1D5DB"; // chalk dot
      break;
    case "wide":
      distance = 0.24 + r2 * 0.1;
      height = 0.08;
      color = "#C4B5FD";
      break;
    default:
      distance = 0.36 + Math.min(ball.runsScored, 3) * 0.14 + r2 * 0.08;
      height = 0.18 + Math.min(ball.runsScored, 3) * 0.06;
      color = "#FFFFFF"; // crisp chalk runs
      break;
  }

  return {
    seq: ball.seq,
    angleRad,
    distance,
    height,
    color,
    eventType: ball.eventType,
    label:
      ball.eventType === "dot"
        ? "•"
        : ball.eventType === "wicket"
        ? "W"
        : ball.eventType === "wide"
        ? "Wd"
        : ball.eventType,
    overLabel: `${ball.over - 1}.${ball.ballInOver}`,
    batter: ball.batter,
  };
}
