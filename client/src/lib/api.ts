import type {
  BallMessage,
  ChatMessage,
  InningsSummary,
  LeaderboardRow,
  Match,
  Prediction,
  PredictionBucket,
  User,
} from "../types";

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export function getWsUrl(matchId: string, since?: number | null): string {
  const configured = (import.meta.env.VITE_WS_URL || "").replace(/\/$/, "");
  const base =
    configured ||
    `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.host}`;

  const params = new URLSearchParams({ matchId });
  if (since !== undefined && since !== null && since >= 0) {
    params.set("since", String(since));
  }
  return `${base}/ws?${params.toString()}`;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data?.error || `Request failed (${res.status})`, res.status);
  }
  return data as T;
}

export function signup(payload: { name: string; email: string; password: string }) {
  return request<{ token: string; user: User }>("/api/auth/signup", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function login(payload: { email: string; password: string }) {
  return request<{ token: string; user: User }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getMe(token: string) {
  return request<{ user: User }>("/api/auth/me", {}, token);
}

export function getMatches() {
  return request<{ matches: Match[] }>("/api/matches");
}

export function getMatch(matchId: string) {
  return request<{ match: Match }>(`/api/matches/${encodeURIComponent(matchId)}`);
}

export function getBallsSince(matchId: string, since?: number) {
  const query = since !== undefined ? `?since=${since}&limit=100` : "?limit=50";
  return request<{ balls: BallMessage[] }>(
    `/api/matches/${encodeURIComponent(matchId)}/balls${query}`
  );
}

export function simulateBall(matchId: string, token: string) {
  return request<{ ball: BallMessage }>(
    `/api/matches/${encodeURIComponent(matchId)}/simulate`,
    { method: "POST" },
    token
  );
}

export function getMyPredictions(matchId: string, token: string) {
  return request<{ predictions: Prediction[] }>(
    `/api/matches/${encodeURIComponent(matchId)}/predictions`,
    {},
    token
  );
}

export function submitPrediction(
  matchId: string,
  payload: { innings: number; over: number; bucket: PredictionBucket },
  token: string
) {
  return request<{ prediction: Prediction }>(
    `/api/matches/${encodeURIComponent(matchId)}/predictions`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    token
  );
}

export function getLeaderboard(matchId: string) {
  return request<{ leaderboard: LeaderboardRow[] }>(
    `/api/matches/${encodeURIComponent(matchId)}/leaderboard`
  );
}

export function getChatHistory(matchId: string) {
  return request<{ messages: ChatMessage[] }>(
    `/api/matches/${encodeURIComponent(matchId)}/chat?limit=50`
  );
}

export function sendChatMessage(matchId: string, text: string, token: string) {
  return request<{ message: ChatMessage }>(
    `/api/matches/${encodeURIComponent(matchId)}/chat`,
    {
      method: "POST",
      body: JSON.stringify({ text }),
    },
    token
  );
}

export function askTheMatch(matchId: string, question: string) {
  return request<{ answer: string; grounded: boolean; source: string }>(
    `/api/matches/${encodeURIComponent(matchId)}/ask`,
    {
      method: "POST",
      body: JSON.stringify({ question }),
    }
  );
}

export function getSummaries(matchId: string) {
  return request<{ summaries: InningsSummary[] }>(
    `/api/matches/${encodeURIComponent(matchId)}/summaries`
  );
}
