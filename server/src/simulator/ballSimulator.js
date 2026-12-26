const prisma = require("../config/db");
const config = require("../config/env");
const matchEvents = require("../config/events");
const {
  generateAiBallCommentary,
  generateInningsSummary,
} = require("../services/ai");
const {
  pickWeightedEvent,
  getPlayers,
  formatOvers,
  calcRunRate,
  getBucket,
  scorePrediction,
  generateFallbackCommentary,
} = require("../utils/cricket");

const simulatorState = {
  timer: null,
  running: false,
  inFlight: false,
};

async function scoreCompletedOver(tx, matchId, innings, over) {
  const overBalls = await tx.ball.findMany({
    where: { matchId, innings, over },
    select: { runsScored: true },
  });

  const actualRuns = overBalls.reduce((sum, b) => sum + b.runsScored, 0);
  const actualBucket = getBucket(actualRuns);

  const pendingPredictions = await tx.prediction.findMany({
    where: { matchId, innings, over, status: "pending" },
  });

  for (const pred of pendingPredictions) {
    const pointsAwarded = scorePrediction(pred.bucket, actualBucket);
    await tx.prediction.update({
      where: { id: pred.id },
      data: {
        status: "scored",
        actualRuns,
        actualBucket,
        pointsAwarded,
      },
    });
  }
}

async function simulateOneBall(matchId = "demo") {
  const event = pickWeightedEvent();

  const result = await prisma.$transaction(async (tx) => {
    const match = await tx.match.findUnique({ where: { id: matchId } });
    if (!match) {
      const err = new Error(`Match '${matchId}' not found`);
      err.status = 404;
      throw err;
    }

    const nextSeq = match.lastSeq + 1;
    const currentInnings = match.innings;
    const currentOver = Math.floor(match.legalBalls / 6) + 1;
    const nextLegalBalls = event.isLegal ? match.legalBalls + 1 : match.legalBalls;
    const ballInOver = event.isLegal
      ? ((nextLegalBalls - 1) % 6) + 1
      : (match.legalBalls % 6) + 1;

    const newRuns = match.runs + event.runsScored;
    const newWickets = event.isWicket ? Math.min(match.wickets + 1, 10) : match.wickets;
    const totalOvers = formatOvers(nextLegalBalls);
    const runRate = calcRunRate(newRuns, nextLegalBalls);

    const { batter, bowler } = getPlayers(
      match.battingTeam,
      match.bowlingTeam,
      match.legalBalls,
      match.wickets
    );

    const commentary = generateFallbackCommentary({
      eventType: event.eventType,
      batter,
      bowler,
      runsScored: event.runsScored,
    });

    const ball = await tx.ball.create({
      data: {
        matchId,
        seq: nextSeq,
        innings: currentInnings,
        over: currentOver,
        ballInOver,
        runsScored: event.runsScored,
        extraType: event.extraType,
        isWicket: event.isWicket,
        isLegal: event.isLegal,
        eventType: event.eventType,
        batter,
        bowler,
        commentary,
        totalRuns: newRuns,
        totalWickets: newWickets,
        totalOvers,
        runRate,
      },
    });

    const overCompleted = event.isLegal && nextLegalBalls % 6 === 0;
    const maxBalls = match.oversLimit * 6;
    const targetChased =
      currentInnings === 2 && match.target !== null && newRuns >= match.target;
    const inningsEnded =
      newWickets >= 10 || nextLegalBalls >= maxBalls || targetChased;

    if (overCompleted || inningsEnded) {
      await scoreCompletedOver(tx, matchId, currentInnings, currentOver);
    }

    let matchUpdate = {
      runs: newRuns,
      wickets: newWickets,
      legalBalls: nextLegalBalls,
      lastSeq: nextSeq,
      status: "live",
    };

    if (inningsEnded) {
      if (currentInnings === 1) {
        // Flip to 2nd innings cleanly
        matchUpdate = {
          battingTeam: match.teamB,
          bowlingTeam: match.teamA,
          innings: 2,
          runs: 0,
          wickets: 0,
          legalBalls: 0,
          target: newRuns + 1,
          lastSeq: nextSeq,
          status: "live",
        };
      } else {
        // Loop forever: reset to fresh 1st innings while keeping seq increasing
        matchUpdate = {
          battingTeam: match.teamA,
          bowlingTeam: match.teamB,
          innings: 1,
          runs: 0,
          wickets: 0,
          legalBalls: 0,
          target: null,
          lastSeq: nextSeq,
          status: "live",
        };
      }
    }

    const updatedMatch = await tx.match.update({
      where: { id: matchId },
      data: matchUpdate,
    });

    return { ball, match: updatedMatch, inningsEnded };
  });

  const payload = {
    type: "ball",
    matchId: result.ball.matchId,
    seq: result.ball.seq,
    innings: result.ball.innings,
    over: result.ball.over,
    ballInOver: result.ball.ballInOver,
    runsScored: result.ball.runsScored,
    extraType: result.ball.extraType,
    isWicket: result.ball.isWicket,
    isLegal: result.ball.isLegal,
    eventType: result.ball.eventType,
    batter: result.ball.batter,
    bowler: result.ball.bowler,
    commentary: result.ball.commentary,
    score: {
      runs: result.ball.totalRuns,
      wickets: result.ball.totalWickets,
      overs: result.ball.totalOvers,
      runRate: result.ball.runRate,
    },
    matchState: {
      innings: result.match.innings,
      battingTeam: result.match.battingTeam,
      bowlingTeam: result.match.bowlingTeam,
      target: result.match.target,
      runs: result.match.runs,
      wickets: result.match.wickets,
      overs: formatOvers(result.match.legalBalls),
      runRate: calcRunRate(result.match.runs, result.match.legalBalls),
      lastSeq: result.match.lastSeq,
    },
    createdAt: result.ball.createdAt,
  };

  matchEvents.emit("ball", payload);

  // Fire-and-forget AI commentary enhancement on key deliveries (4, 6, wicket)
  // so the 2.5s simulator stays well within free-tier LLM rate limits
  const isKeyEvent = event.eventType === "4" || event.eventType === "6" || event.eventType === "wicket";
  if (isKeyEvent && config.llmApiKey && !config.llmApiKey.startsWith("your_")) {
    generateAiBallCommentary(payload)
      .then(async (aiLine) => {
        if (!aiLine) return;
        await prisma.ball.update({
          where: { id: result.ball.id },
          data: { commentary: aiLine },
        });
        matchEvents.emit("commentary", {
          type: "commentary",
          matchId: payload.matchId,
          seq: payload.seq,
          commentary: aiLine,
        });
      })
      .catch(() => {
        // Keep fallback commentary on any AI failure or rate limit
      });
  }

  // G2: Fire-and-forget AI innings summary (3 highlights) when an innings ends
  if (result.inningsEnded) {
    const finishedInnings = result.ball.innings;
    prisma.ball
      .findMany({
        where: { matchId: payload.matchId, seq: { lte: result.ball.seq } },
        orderBy: { seq: "desc" },
        take: 60,
      })
      .then(async (recentBalls) => {
        // Take only the contiguous balls from the just-completed innings
        const inningsBallsDesc = [];
        for (const b of recentBalls) {
          if (b.innings !== finishedInnings) break;
          inningsBallsDesc.push(b);
        }
        const inningsBalls = inningsBallsDesc.reverse();
        const highlights = await generateInningsSummary(
          { ...result.match, battingTeam: payload.matchState ? result.match.bowlingTeam : result.match.battingTeam },
          finishedInnings,
          inningsBalls
        );
        const savedSummary = await prisma.inningsSummary.create({
          data: {
            matchId: payload.matchId,
            innings: finishedInnings,
            highlights,
          },
        });
        matchEvents.emit("summary", {
          type: "summary",
          id: savedSummary.id,
          matchId: payload.matchId,
          innings: finishedInnings,
          highlights,
          createdAt: savedSummary.createdAt,
        });
      })
      .catch((err) => {
        console.error("[Summary] Error creating innings summary:", err.message);
      });
  }

  return payload;
}

function startDemoSimulator() {
  if (simulatorState.running) return;
  simulatorState.running = true;

  const tick = async () => {
    if (!simulatorState.running) return;
    if (!simulatorState.inFlight) {
      simulatorState.inFlight = true;
      try {
        await simulateOneBall("demo");
      } catch (err) {
        console.error("[Simulator] Error generating ball:", err.message);
      } finally {
        simulatorState.inFlight = false;
      }
    }
    simulatorState.timer = setTimeout(tick, config.ballIntervalMs);
  };

  simulatorState.timer = setTimeout(tick, config.ballIntervalMs);
  console.log(`[Simulator] Always-live demo match running every ${config.ballIntervalMs}ms`);
}

function stopDemoSimulator() {
  simulatorState.running = false;
  if (simulatorState.timer) {
    clearTimeout(simulatorState.timer);
    simulatorState.timer = null;
  }
}

module.exports = {
  simulateOneBall,
  startDemoSimulator,
  stopDemoSimulator,
};
