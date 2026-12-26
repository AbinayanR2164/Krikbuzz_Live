const { WebSocketServer, WebSocket } = require("ws");
const { URL } = require("url");
const prisma = require("../config/db");
const matchEvents = require("../config/events");
const { formatOvers, calcRunRate } = require("../utils/cricket");

function formatBallMessage(ball) {
  return {
    type: "ball",
    matchId: ball.matchId,
    seq: ball.seq,
    innings: ball.innings,
    over: ball.over,
    ballInOver: ball.ballInOver,
    runsScored: ball.runsScored,
    extraType: ball.extraType,
    isWicket: ball.isWicket,
    isLegal: ball.isLegal,
    eventType: ball.eventType,
    batter: ball.batter,
    bowler: ball.bowler,
    commentary: ball.commentary,
    score: {
      runs: ball.totalRuns,
      wickets: ball.totalWickets,
      overs: ball.totalOvers,
      runRate: ball.runRate,
    },
    createdAt: ball.createdAt,
  };
}

function safeSend(ws, data) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(data));
  }
}

function attachWebSocketHub(httpServer) {
  const wss = new WebSocketServer({ server: httpServer, path: "/ws" });
  const rooms = new Map(); // matchId -> Set<WebSocket>

  function addToRoom(matchId, ws) {
    if (!rooms.has(matchId)) {
      rooms.set(matchId, new Set());
    }
    rooms.get(matchId).add(ws);
  }

  function removeFromRoom(matchId, ws) {
    const clients = rooms.get(matchId);
    if (!clients) return;
    clients.delete(ws);
    if (clients.size === 0) {
      rooms.delete(matchId);
    }
  }

  // Broadcast live ball events to every client in the match room
  matchEvents.on("ball", (payload) => {
    const clients = rooms.get(payload.matchId);
    if (!clients) return;
    for (const ws of clients) {
      if (ws._replaying) {
        ws._replayBuffer.push(payload);
        continue;
      }
      if (payload.seq > ws._lastSentSeq) {
        safeSend(ws, payload);
        ws._lastSentSeq = payload.seq;
      }
    }
  });

  // Broadcast realtime chat messages
  matchEvents.on("chat", (payload) => {
    const clients = rooms.get(payload.matchId);
    if (!clients) return;
    for (const ws of clients) {
      safeSend(ws, payload);
    }
  });

  // Broadcast async AI commentary upgrades (non-blocking)
  matchEvents.on("commentary", (payload) => {
    const clients = rooms.get(payload.matchId);
    if (!clients) return;
    for (const ws of clients) {
      safeSend(ws, payload);
    }
  });

  // Broadcast G2 innings summaries (3 highlights)
  matchEvents.on("summary", (payload) => {
    const clients = rooms.get(payload.matchId);
    if (!clients) return;
    for (const ws of clients) {
      safeSend(ws, payload);
    }
  });

  wss.on("connection", async (ws, req) => {
    const reqUrl = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    const matchId = reqUrl.searchParams.get("matchId") || "demo";
    const sinceParam = reqUrl.searchParams.get("since");
    const hasSince = sinceParam !== null && sinceParam !== "";
    const sinceSeq = hasSince ? Math.max(0, Number.parseInt(sinceParam, 10) || 0) : null;

    ws.isAlive = true;
    ws._replaying = true;
    ws._replayBuffer = [];
    ws._lastSentSeq = sinceSeq ?? 0;

    ws.on("pong", () => {
      ws.isAlive = true;
    });

    ws.on("close", () => {
      removeFromRoom(matchId, ws);
    });

    addToRoom(matchId, ws);

    try {
      // Send missed balls IN ORDER before flushing any live buffered balls
      if (hasSince) {
        // Page replay so a long outage cannot silently truncate catch-up at 500 balls.
        while (ws.readyState === WebSocket.OPEN) {
          const missedBalls = await prisma.ball.findMany({
            where: { matchId, seq: { gt: ws._lastSentSeq } },
            orderBy: { seq: "asc" },
            take: 500,
          });
          if (missedBalls.length === 0) break;
          for (const ball of missedBalls) {
            if (ball.seq > ws._lastSentSeq) {
              safeSend(ws, formatBallMessage(ball));
              ws._lastSentSeq = ball.seq;
            }
          }
          if (missedBalls.length < 500) break;
        }
      } else {
        const match = await prisma.match.findUnique({ where: { id: matchId } });
        if (match) {
          ws._lastSentSeq = match.lastSeq;
          safeSend(ws, {
            type: "snapshot",
            matchId: match.id,
            innings: match.innings,
            battingTeam: match.battingTeam,
            bowlingTeam: match.bowlingTeam,
            runs: match.runs,
            wickets: match.wickets,
            overs: formatOvers(match.legalBalls),
            runRate: calcRunRate(match.runs, match.legalBalls),
            target: match.target,
            lastSeq: match.lastSeq,
            status: match.status,
          });
        }
      }

      // Flush any live balls that arrived while replaying (deduplicated & ordered)
      ws._replayBuffer.sort((a, b) => a.seq - b.seq);
      for (const buffered of ws._replayBuffer) {
        if (buffered.seq > ws._lastSentSeq) {
          safeSend(ws, buffered);
          ws._lastSentSeq = buffered.seq;
        }
      }
      ws._replayBuffer = [];
      ws._replaying = false;
    } catch (err) {
      console.error("[WS] Replay error:", err.message);
      ws._replaying = false;
      ws._replayBuffer = [];
    }
  });

  // Heartbeat to drop dead connections cleanly
  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.isAlive) {
        ws.terminate();
        continue;
      }
      ws.isAlive = false;
      ws.ping();
    }
  }, 30000);

  wss.on("close", () => clearInterval(heartbeat));

  console.log("[WS] Native WebSocket hub attached at /ws");
  return wss;
}

module.exports = { attachWebSocketHub };
