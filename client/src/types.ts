export type UserRole = "fan" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface Match {
  id: string;
  title: string;
  teamA: string;
  teamB: string;
  battingTeam: string;
  bowlingTeam: string;
  innings: number;
  oversLimit: number;
  runs: number;
  wickets: number;
  legalBalls: number;
  overs: string;
  runRate: number;
  target: number | null;
  lastSeq: number;
  status: string;
  updatedAt?: string;
}

export interface BallMessage {
  type: "ball";
  id?: string;
  matchId: string;
  seq: number;
  innings: number;
  over: number;
  ballInOver: number;
  runsScored: number;
  extraType: string | null;
  isWicket: boolean;
  isLegal: boolean;
  eventType: "dot" | "1" | "2" | "3" | "4" | "6" | "wicket" | "wide" | string;
  batter: string;
  bowler: string;
  commentary: string;
  score: {
    runs: number;
    wickets: number;
    overs: string;
    runRate: number;
  };
  matchState?: {
    innings: number;
    battingTeam: string;
    bowlingTeam: string;
    target: number | null;
    runs: number;
    wickets: number;
    overs: string;
    runRate: number;
    lastSeq: number;
  };
  createdAt: string;
}

export interface SnapshotMessage {
  type: "snapshot";
  matchId: string;
  innings: number;
  battingTeam: string;
  bowlingTeam: string;
  runs: number;
  wickets: number;
  overs: string;
  runRate: number;
  target: number | null;
  lastSeq: number;
  status: string;
}

export type SocketStatus = "connecting" | "live" | "reconnecting" | "synced" | "offline";
