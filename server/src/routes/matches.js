const express = require("express");
const prisma = require("../config/db");
const { requireAuth, requireRole } = require("../middleware/auth");
const { formatOvers, calcRunRate } = require("../utils/cricket");
const { simulateOneBall } = require("../simulator/ballSimulator");

const router = express.Router();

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

    const balls = await prisma.ball.findMany({
      where: {
        matchId,
        ...(hasSince ? { seq: { gt: since } } : {}),
      },
      orderBy: { seq: "asc" },
      take: limit,
    });

    return res.json({
      balls: balls.map((ball) => ({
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
