const express = require("express");
const { z } = require("zod");
const prisma = require("../config/db");
const matchEvents = require("../config/events");
const { requireAuth, requireRole } = require("../middleware/auth");
const { createRateLimiter } = require("../middleware/rateLimit");
const { moderateMessage } = require("../services/moderation");
const { askTheMatch } = require("../services/ai");
const { formatOvers, calcRunRate } = require("../utils/cricket");
const { simulateOneBall } = require("../simulator/ballSimulator");

const router = express.Router();
const chatRateLimiter = createRateLimiter({ windowMs: 10_000, max: 5 });

const predictionSchema = z.object({
  innings: z.coerce.number().int().min(1).max(2),
  over: z.coerce.number().int().min(1).max(50),
  bucket: z.enum(["0-5", "6-10", "11+"]),
});

const chatSchema = z.object({
  text: z.string().trim().min(1, "Message cannot be empty").max(300, "Message too long (max 300 chars)"),
});

const askSchema = z.object({
  question: z.string().trim().min(2, "Question is too short").max(300, "Question too long (max 300 chars)"),
});

function serializeMatch(match) {
  return {
    id: match.id,
    title: match.title,
    teamA: match.teamA,
    teamB: match.teamB,
    battingTeam: match.battingTeam,
    bowlingTeam: match.bowlingTeam,
    innings: match.innings,
    oversLimit: match.oversLimit,
    runs: match.runs,
    wickets: match.wickets,
    legalBalls: match.legalBalls,
    overs: formatOvers(match.legalBalls),
    runRate: calcRunRate(match.runs, match.legalBalls),
    target: match.target,
    lastSeq: match.lastSeq,
    status: match.status,
    updatedAt: match.updatedAt,
  };
}

// GET /api/matches
router.get("/", async (_req, res, next) => {
  try {
    const matches = await prisma.match.findMany({
      orderBy: { createdAt: "asc" },
    });
    return res.json({
      matches: matches.map(serializeMatch),
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/matches/:id
router.get("/:id", async (req, res, next) => {
  try {
    const match = await prisma.match.findUnique({
      where: { id: req.params.id },
    });
    if (!match) {
      return res.status(404).json({ error: "Match not found" });
    }
    return res.json({ match: serializeMatch(match) });
  } catch (err) {
    return next(err);
  }
});

// GET /api/matches/:id/balls?since=<seq>
router.get("/:id/balls", async (req, res, next) => {
  try {
    const matchId = req.params.id;
    const sinceRaw = req.query.since;
    const hasSince = sinceRaw !== undefined && sinceRaw !== "";
    const since = hasSince ? Math.max(0, Number.parseInt(String(sinceRaw), 10) || 0) : 0;
    const limit = Math.min(500, Math.max(1, Number.parseInt(String(req.query.limit || "100"), 10) || 100));

    const match = await prisma.match.findUnique({ where: { id: matchId } });
    if (!match) {
      return res.status(404).json({ error: "Match not found" });
    }

    const ballsRaw = hasSince
      ? await prisma.ball.findMany({
          where: {
            matchId,
            seq: { gt: since },
          },
          orderBy: { seq: "asc" },
          take: limit,
        })
      : (
          await prisma.ball.findMany({
            where: { matchId },
            orderBy: { seq: "desc" },
            take: limit,
          })
        ).reverse();

    return res.json({
      balls: ballsRaw.map((ball) => ({
        id: ball.id,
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
      })),
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/matches/:id/predictions (logged-in user's predictions)
router.get("/:id/predictions", requireAuth, async (req, res, next) => {
  try {
    const predictions = await prisma.prediction.findMany({
      where: {
        matchId: req.params.id,
        userId: req.user.id,
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    return res.json({ predictions });
  } catch (err) {
    return next(err);
  }
});

// POST /api/matches/:id/predictions { innings, over, bucket }
router.post("/:id/predictions", requireAuth, async (req, res, next) => {
  try {
    const parsed = predictionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid prediction payload. Expected { innings, over, bucket: '0-5' | '6-10' | '11+' }",
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const matchId = req.params.id;
    const { innings, over, bucket } = parsed.data;

    const match = await prisma.match.findUnique({ where: { id: matchId } });
    if (!match) {
      return res.status(404).json({ error: "Match not found" });
    }

    if (over > match.oversLimit) {
      return res.status(400).json({
        error: `Over must be between 1 and ${match.oversLimit} for this match`,
      });
    }

    // Lock predictions once the innings/over has already started
    if (innings < match.innings) {
      return res.status(409).json({ error: "Prediction locked: innings already completed" });
    }

    if (innings === match.innings) {
      const currentOver = Math.floor(match.legalBalls / 6) + 1;
      if (over < currentOver) {
        return res.status(409).json({ error: `Prediction locked: over ${over} already finished` });
      }
      if (over === currentOver) {
        const alreadyStarted = await prisma.ball.count({
          where: { matchId, innings, over },
        });
        if (alreadyStarted > 0 || match.legalBalls % 6 > 0) {
          return res.status(409).json({ error: `Prediction locked: over ${over} already started` });
        }
      }
    }

    const prediction = await prisma.prediction.create({
      data: {
        userId: req.user.id,
        matchId,
        innings,
        over,
        bucket,
        status: "pending",
      },
    });

    return res.status(201).json({ prediction });
  } catch (err) {
    if (err.code === "P2002") {
      return res.status(409).json({
        error: "You already submitted a prediction for this over",
      });
    }
    return next(err);
  }
});

// GET /api/matches/:id/leaderboard
router.get("/:id/leaderboard", async (req, res, next) => {
  try {
    const matchId = req.params.id;
    const match = await prisma.match.findUnique({ where: { id: matchId } });
    if (!match) {
      return res.status(404).json({ error: "Match not found" });
    }

    const grouped = await prisma.prediction.groupBy({
      by: ["userId"],
      where: { matchId },
      _sum: { pointsAwarded: true },
      _count: { _all: true },
    });

    const userIds = grouped.map((g) => g.userId);
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true, role: true },
    });
    const userMap = new Map(users.map((u) => [u.id, u]));

    const exactCounts = await prisma.prediction.groupBy({
      by: ["userId"],
      where: { matchId, pointsAwarded: 10 },
      _count: { _all: true },
    });
    const exactMap = new Map(exactCounts.map((e) => [e.userId, e._count._all]));

    const leaderboard = grouped
      .map((entry) => {
        const user = userMap.get(entry.userId);
        return {
          userId: entry.userId,
          name: user?.name || "Fan",
          points: entry._sum.pointsAwarded || 0,
          predictions: entry._count._all,
          exactHits: exactMap.get(entry.userId) || 0,
        };
      })
      .sort((a, b) => b.points - a.points || b.exactHits - a.exactHits || a.name.localeCompare(b.name))
      .map((row, idx) => ({ rank: idx + 1, ...row }));

    return res.json({ leaderboard });
  } catch (err) {
    return next(err);
  }
});

// GET /api/matches/:id/chat
router.get("/:id/chat", async (req, res, next) => {
  try {
    const matchId = req.params.id;
    const limit = Math.min(100, Math.max(1, Number.parseInt(String(req.query.limit || "50"), 10) || 50));

    const messages = await prisma.chatMessage.findMany({
      where: { matchId, isFlagged: false },
      orderBy: { createdAt: "desc" },
      take: limit,
      include: {
        user: { select: { id: true, name: true, role: true } },
      },
    });

    return res.json({
      messages: messages.reverse().map((m) => ({
        type: "chat",
        id: m.id,
        matchId: m.matchId,
        userId: m.userId,
        userName: m.user.name,
        userRole: m.user.role,
        text: m.text,
        createdAt: m.createdAt,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/matches/:id/chat { text }
router.post("/:id/chat", requireAuth, async (req, res, next) => {
  try {
    const parsed = chatSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || "Invalid chat message",
      });
    }

    const matchId = req.params.id;
    const match = await prisma.match.findUnique({ where: { id: matchId } });
    if (!match) {
      return res.status(404).json({ error: "Match not found" });
    }

    // Rate limit: 5 messages per 10 seconds per fan
    const limitResult = chatRateLimiter.check(req.user.id);
    if (!limitResult.allowed) {
      const retryAfterSec = Math.ceil(limitResult.retryAfterMs / 1000);
      res.setHeader("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        error: `Rate limit exceeded: max 5 messages per 10 seconds. Try again in ${retryAfterSec}s.`,
        retryAfterMs: limitResult.retryAfterMs,
      });
    }

    const { text } = parsed.data;
    const modResult = await moderateMessage(text);
    if (modResult.unavailable) {
      return res.status(503).json({
        error: modResult.reason,
        moderated: false,
        source: modResult.source,
      });
    }
    if (modResult.blocked) {
      await prisma.chatMessage.create({
        data: {
          userId: req.user.id,
          matchId,
          text,
          isFlagged: true,
        },
      });
      return res.status(422).json({
        error: modResult.reason || "Message blocked by AI moderation",
        moderated: true,
        source: modResult.source,
      });
    }

    const saved = await prisma.chatMessage.create({
      data: {
        userId: req.user.id,
        matchId,
        text,
        isFlagged: false,
      },
      include: {
        user: { select: { id: true, name: true, role: true } },
      },
    });

    const payload = {
      type: "chat",
      id: saved.id,
      matchId: saved.matchId,
      userId: saved.userId,
      userName: saved.user.name,
      userRole: saved.user.role,
      text: saved.text,
      createdAt: saved.createdAt,
    };

    matchEvents.emit("chat", payload);
    return res.status(201).json({ message: payload });
  } catch (err) {
    return next(err);
  }
});

// POST /api/matches/:id/ask { question } -> { answer }
router.post("/:id/ask", async (req, res, next) => {
  try {
    const parsed = askSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || "Invalid question",
      });
    }

    const matchId = req.params.id;
    const match = await prisma.match.findUnique({ where: { id: matchId } });
    if (!match) {
      return res.status(404).json({ error: "Match not found" });
    }

    const latestBallsDesc = await prisma.ball.findMany({
      where: { matchId },
      orderBy: { seq: "desc" },
      take: 120,
    });

    // Scope Q&A to the current live match (current innings + preceding Innings 1 if in Innings 2)
    const scopedDesc = [];
    let phase = match.innings; // 2 -> collect inn 2, then inn 1; 1 -> collect inn 1 only
    for (const b of latestBallsDesc) {
      if (phase === 2) {
        if (b.innings === 2) {
          scopedDesc.push(b);
        } else if (b.innings === 1) {
          phase = 1;
          scopedDesc.push(b);
        } else {
          break;
        }
      } else if (b.innings === 1) {
        scopedDesc.push(b);
      } else {
        break;
      }
    }
    const balls = scopedDesc.reverse();

    const result = await askTheMatch(parsed.data.question, match, balls);
    return res.json({
      answer: result.answer,
      grounded: result.grounded,
      source: result.source,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/matches/:id/summaries (G2 innings summaries)
router.get("/:id/summaries", async (req, res, next) => {
  try {
    const summaries = await prisma.inningsSummary.findMany({
      where: { matchId: req.params.id },
      orderBy: { createdAt: "desc" },
      take: 6,
    });
    return res.json({ summaries });
  } catch (err) {
    return next(err);
  }
});

// POST /api/matches/:id/simulate (admin only)
router.post("/:id/simulate", requireAuth, requireRole("admin"), async (req, res, next) => {
  try {
    const ball = await simulateOneBall(req.params.id);
    return res.status(201).json({ ball });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
