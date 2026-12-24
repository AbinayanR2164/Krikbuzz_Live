import { useEffect, useRef, useState } from "react";
import { getBallsSince, getChatHistory, getMatch, getSummaries, getWsUrl } from "../lib/api";
import type {
  BallMessage,
  ChatMessage,
  InningsSummary,
  Match,
  SnapshotMessage,
  SocketStatus,
} from "../types";

const MAX_STORED_BALLS = 150;
const MAX_BACKOFF_MS = 8000;

interface UseMatchSocketResult {
  match: Match | null;
  balls: BallMessage[];
  chatMessages: ChatMessage[];
  summaries: InningsSummary[];
  status: SocketStatus;
  loading: boolean;
  error: string | null;
  lastSeq: number;
  replayedCount: number;
  retry: () => void;
}

export function useMatchSocket(matchId: string): UseMatchSocketResult {
  const [match, setMatch] = useState<Match | null>(null);
  const [balls, setBalls] = useState<BallMessage[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [summaries, setSummaries] = useState<InningsSummary[]>([]);
  const [status, setStatus] = useState<SocketStatus>("connecting");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastSeq, setLastSeq] = useState(0);
  const [replayedCount, setReplayedCount] = useState(0);
  const [retryTick, setRetryTick] = useState(0);

  const ballsMapRef = useRef<Map<number, BallMessage>>(new Map());
  const chatIdsRef = useRef<Set<string>>(new Set());
  const lastSeqRef = useRef(0);
  const hasConnectedOnceRef = useRef(false);
  const retryAttemptRef = useRef(0);
  const reconnectTimerRef = useRef<number | null>(null);
  const syncedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let disposed = false;
    let socket: WebSocket | null = null;

    ballsMapRef.current = new Map();
    chatIdsRef.current = new Set();
    lastSeqRef.current = 0;
    hasConnectedOnceRef.current = false;
    retryAttemptRef.current = 0;
    setBalls([]);
    setChatMessages([]);
    setMatch(null);
    setLoading(true);
    setError(null);
    setLastSeq(0);
    setReplayedCount(0);
    setStatus("connecting");

    function upsertBall(ball: BallMessage, fromReplay: boolean) {
      if (ballsMapRef.current.has(ball.seq)) return false;

      ballsMapRef.current.set(ball.seq, ball);
      if (ball.seq > lastSeqRef.current) {
        lastSeqRef.current = ball.seq;
        setLastSeq(ball.seq);
      }

      const sortedDesc = Array.from(ballsMapRef.current.values())
        .sort((a, b) => b.seq - a.seq)
        .slice(0, MAX_STORED_BALLS);

      // Keep map bounded in memory
      if (ballsMapRef.current.size > MAX_STORED_BALLS + 50) {
        ballsMapRef.current = new Map(sortedDesc.map((b) => [b.seq, b]));
      }

      setBalls(sortedDesc);

      setMatch((prev) => {
        if (!prev) return prev;
        if (ball.matchState) {
          const [ovW, ovB] = (ball.matchState.overs || "0.0").split(".").map((n) => Number(n) || 0);
          return {
            ...prev,
            innings: ball.matchState.innings,
            battingTeam: ball.matchState.battingTeam,
            bowlingTeam: ball.matchState.bowlingTeam,
            target: ball.matchState.target,
            runs: ball.matchState.runs,
            wickets: ball.matchState.wickets,
            legalBalls: ovW * 6 + ovB,
            overs: ball.matchState.overs,
            runRate: ball.matchState.runRate,
            lastSeq: Math.max(prev.lastSeq, ball.matchState.lastSeq),
          };
        }
        return {
          ...prev,
          runs: ball.score.runs,
          wickets: ball.score.wickets,
          overs: ball.score.overs,
          runRate: ball.score.runRate,
          lastSeq: Math.max(prev.lastSeq, ball.seq),
        };
      });

      if (fromReplay) {
        setReplayedCount((c) => c + 1);
      }
      return true;
    }

    function applySnapshot(snapshot: SnapshotMessage) {
      setMatch((prev) => ({
        id: snapshot.matchId,
        title: prev?.title || "IND vs AUS — Live Demo T5",
        teamA: prev?.teamA || snapshot.battingTeam,
        teamB: prev?.teamB || snapshot.bowlingTeam,
        battingTeam: snapshot.battingTeam,
        bowlingTeam: snapshot.bowlingTeam,
        innings: snapshot.innings,
        oversLimit: prev?.oversLimit || 5,
        runs: snapshot.runs,
        wickets: snapshot.wickets,
        legalBalls: prev?.legalBalls || 0,
        overs: snapshot.overs,
        runRate: snapshot.runRate,
        target: snapshot.target,
        lastSeq: snapshot.lastSeq,
        status: snapshot.status,
      }));
      if (snapshot.lastSeq > lastSeqRef.current) {
        lastSeqRef.current = snapshot.lastSeq;
        setLastSeq(snapshot.lastSeq);
      }
    }

    function clearTimers() {
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (syncedTimerRef.current !== null) {
        window.clearTimeout(syncedTimerRef.current);
        syncedTimerRef.current = null;
      }
    }

    function scheduleReconnect() {
      if (disposed) return;
      if (!navigator.onLine) {
        setStatus("offline");
        return;
      }
      setStatus("reconnecting");
      const delay = Math.min(500 * 2 ** retryAttemptRef.current, MAX_BACKOFF_MS);
      retryAttemptRef.current += 1;
      reconnectTimerRef.current = window.setTimeout(() => {
        connectSocket();
      }, delay);
    }

    function connectSocket() {
      if (disposed) return;
      if (!navigator.onLine) {
        setStatus("offline");
        return;
      }

      const isReconnect = hasConnectedOnceRef.current;
      const since = isReconnect ? lastSeqRef.current : lastSeqRef.current;
      const wsUrl = getWsUrl(matchId, since);

      if (isReconnect) {
        setStatus("reconnecting");
      }

      socket = new WebSocket(wsUrl);

      socket.onopen = () => {
        if (disposed) return;
        const wasReconnect = hasConnectedOnceRef.current;
        hasConnectedOnceRef.current = true;
        retryAttemptRef.current = 0;
        setError(null);

        if (wasReconnect) {
          setStatus("synced");
          syncedTimerRef.current = window.setTimeout(() => {
            if (!disposed) setStatus("live");
          }, 2000);
        } else {
          setStatus("live");
        }
      };

      socket.onmessage = (event) => {
        if (disposed) return;
        try {
          const data = JSON.parse(event.data);
          if (data?.type === "ball" && typeof data.seq === "number") {
            const isCatchUp = data.seq <= lastSeqRef.current ? false : isReconnect;
            upsertBall(data as BallMessage, isCatchUp);
          } else if (data?.type === "chat" && data.id) {
            if (!chatIdsRef.current.has(data.id)) {
              chatIdsRef.current.add(data.id);
              setChatMessages((prev) => [...prev.slice(-99), data as ChatMessage]);
            }
          } else if (data?.type === "commentary" && typeof data.seq === "number") {
            const existing = ballsMapRef.current.get(data.seq);
            if (existing && typeof data.commentary === "string") {
              ballsMapRef.current.set(data.seq, { ...existing, commentary: data.commentary });
              setBalls((prev) =>
                prev.map((b) =>
                  b.seq === data.seq ? { ...b, commentary: data.commentary } : b
                )
              );
            }
          } else if (data?.type === "summary" && Array.isArray(data.highlights)) {
            setSummaries((prev) => [data as InningsSummary, ...prev.slice(0, 5)]);
          } else if (data?.type === "snapshot") {
            applySnapshot(data as SnapshotMessage);
          }
        } catch {
          // Ignore malformed payloads
        }
      };

      socket.onerror = () => {
        // Close event handles retry
      };

      socket.onclose = () => {
        if (disposed) return;
        scheduleReconnect();
      };
    }

    async function hydrateAndConnect() {
      try {
        const [{ match: initialMatch }, { balls: initialBalls }, chatRes, summaryRes] =
          await Promise.all([
            getMatch(matchId),
            getBallsSince(matchId),
            getChatHistory(matchId).catch(() => ({ messages: [] as ChatMessage[] })),
            getSummaries(matchId).catch(() => ({ summaries: [] as InningsSummary[] })),
          ]);
        if (disposed) return;

        setMatch(initialMatch);
        // Load latest 100 balls first without duplicate seqs
        const recent = initialBalls.slice(-100);
        for (const ball of recent) {
          upsertBall(ball, false);
        }
        const initialChat = chatRes.messages.slice(-100);
        chatIdsRef.current = new Set(initialChat.map((m) => m.id));
        setChatMessages(initialChat);
        setSummaries(summaryRes.summaries || []);
        setLoading(false);
      } catch (err) {
        if (disposed) return;
        const msg = err instanceof Error ? err.message : "Failed to load match data";
        setError(msg);
        setLoading(false);
      } finally {
        if (!disposed) connectSocket();
      }
    }

    function handleOnline() {
      if (disposed) return;
      retryAttemptRef.current = 0;
      if (!socket || socket.readyState === WebSocket.CLOSED) {
        connectSocket();
      }
    }

    function handleOffline() {
      if (disposed) return;
      setStatus("offline");
    }

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    hydrateAndConnect();

    return () => {
      disposed = true;
      clearTimers();
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      if (socket && socket.readyState < WebSocket.CLOSING) {
        socket.close();
      }
    };
  }, [matchId, retryTick]);

  return {
    match,
    balls,
    chatMessages,
    summaries,
    status,
    loading,
    error,
    lastSeq,
    replayedCount,
    retry: () => setRetryTick((t) => t + 1),
  };
}
