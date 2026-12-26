import { describe, it, expect } from "vitest";
import {
  computeMatchStats,
  answerGroundedDeterministic,
} from "../src/services/ai.js";

const mockMatch = {
  id: "demo",
  title: "IND vs AUS",
  innings: 1,
  battingTeam: "IND",
  bowlingTeam: "AUS",
  runs: 11,
  wickets: 1,
  legalBalls: 3,
  target: null,
};

const mockBalls = [
  {
    seq: 1,
    innings: 1,
    over: 1,
    ballInOver: 1,
    batter: "V. Kohli",
    bowler: "M. Starc",
    runsScored: 6,
    isWicket: false,
    isLegal: true,
    extraType: null,
    eventType: "6",
    totalRuns: 6,
    totalWickets: 0,
    totalOvers: "0.1",
  },
  {
    seq: 2,
    innings: 1,
    over: 1,
    ballInOver: 2,
    batter: "V. Kohli",
    bowler: "M. Starc",
    runsScored: 4,
    isWicket: false,
    isLegal: true,
    extraType: null,
    eventType: "4",
    totalRuns: 10,
    totalWickets: 0,
    totalOvers: "0.2",
  },
  {
    seq: 3,
    innings: 1,
    over: 1,
    ballInOver: 3,
    batter: "R. Sharma",
    bowler: "M. Starc",
    runsScored: 0,
    isWicket: true,
    isLegal: true,
    extraType: null,
    eventType: "wicket",
    totalRuns: 10,
    totalWickets: 1,
    totalOvers: "0.3",
  },
  {
    seq: 4,
    innings: 1,
    over: 1,
    ballInOver: 4,
    batter: "S. Gill",
    bowler: "M. Starc",
    runsScored: 1,
    isWicket: false,
    isLegal: false,
    extraType: "wide",
    eventType: "wide",
    totalRuns: 11,
    totalWickets: 1,
    totalOvers: "0.3",
  },
];

describe("AI grounded stats & guardrails", () => {
  it("computes accurate top scorer, bowler, and boundaries", () => {
    const stats = computeMatchStats(mockMatch, mockBalls);
    expect(stats.topScorer.name).toBe("V. Kohli");
    expect(stats.topScorer.runs).toBe(10);
    expect(stats.topBowler.name).toBe("M. Starc");
    expect(stats.topBowler.wickets).toBe(1);
    expect(stats.totalSixes).toBe(1);
    expect(stats.totalFours).toBe(1);
    expect(stats.totalWides).toBe(1);
  });

  it("answers grounded stat questions accurately", () => {
    const stats = computeMatchStats(mockMatch, mockBalls);
    const ans = answerGroundedDeterministic("Who is the top scorer?", stats);
    expect(ans).toContain("V. Kohli");
    expect(ans).toContain("10 runs");

    const sixAns = answerGroundedDeterministic("How many sixes?", stats);
    expect(sixAns).toContain("1 six");
  });

  it("refuses unanswerable questions without inventing facts", () => {
    const stats = computeMatchStats(mockMatch, mockBalls);
    const weatherAns = answerGroundedDeterministic("What is the weather at the stadium?", stats);
    expect(weatherAns.toLowerCase()).toContain("not available");

    const salaryAns = answerGroundedDeterministic("What is Kohli's auction salary?", stats);
    expect(salaryAns.toLowerCase()).toContain("not available");
  });

  it("answers custom player, last ball, and match summary questions", () => {
    const stats = computeMatchStats(mockMatch, mockBalls);
    const kohliAns = answerGroundedDeterministic("How many runs did Kohli score?", stats);
    expect(kohliAns).toContain("V. Kohli");
    expect(kohliAns).toContain("10 runs");

    const starcAns = answerGroundedDeterministic("How many wickets did Starc take?", stats);
    expect(starcAns).toContain("M. Starc");
    expect(starcAns).toContain("1 wicket");

    const sumAns = answerGroundedDeterministic("Summarize the match situation", stats);
    expect(sumAns).toContain("11/1");
    expect(sumAns).toContain("Top scorer: V. Kohli");
  });

  it("handles ordinal specific-event questions accurately (e.g., 7th six in 1st innings)", () => {
    const stats = computeMatchStats(mockMatch, mockBalls);
    const firstSix = answerGroundedDeterministic("Who hit the 1st six in first innings?", stats);
    expect(firstSix).toContain("V. Kohli");
    expect(firstSix).toContain("1st six");

    const seventhSix = answerGroundedDeterministic("Who hit the 7th six in first innings?", stats);
    expect(seventhSix).toContain("Only 1 six");
    expect(seventhSix).toContain("no 7th six");
  });

  it("understands word ordinals and combined boundary counts", () => {
    const stats = computeMatchStats(mockMatch, mockBalls);
    const thirdFour = answerGroundedDeterministic("Who hit the third four?", stats);
    expect(thirdFour).toContain("Only 1 four");
    const boundaries = answerGroundedDeterministic("Till now how many 4 and 6?", stats);
    expect(boundaries).toContain("1 four and 1 six");
  });
});
