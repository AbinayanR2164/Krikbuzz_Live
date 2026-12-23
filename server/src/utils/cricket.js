const TEAMS = {
  IND: {
    batters: ["R. Sharma", "V. Kohli", "S. Gill", "S. Yadav", "H. Pandya", "R. Jadeja"],
    bowlers: ["J. Bumrah", "M. Shami", "M. Siraj", "A. Singh", "K. Yadav"],
  },
  AUS: {
    batters: ["D. Warner", "T. Head", "S. Smith", "M. Marsh", "G. Maxwell", "P. Cummins"],
    bowlers: ["M. Starc", "P. Cummins", "J. Hazlewood", "A. Zampa", "C. Green"],
  },
};

const WEIGHTED_EVENTS = [
  { eventType: "dot", runsScored: 0, isWicket: false, isLegal: true, extraType: null, weight: 28 },
  { eventType: "1", runsScored: 1, isWicket: false, isLegal: true, extraType: null, weight: 30 },
  { eventType: "2", runsScored: 2, isWicket: false, isLegal: true, extraType: null, weight: 12 },
  { eventType: "3", runsScored: 3, isWicket: false, isLegal: true, extraType: null, weight: 2 },
  { eventType: "4", runsScored: 4, isWicket: false, isLegal: true, extraType: null, weight: 12 },
  { eventType: "6", runsScored: 6, isWicket: false, isLegal: true, extraType: null, weight: 6 },
  { eventType: "wicket", runsScored: 0, isWicket: true, isLegal: true, extraType: null, weight: 6 },
  { eventType: "wide", runsScored: 1, isWicket: false, isLegal: false, extraType: "wide", weight: 4 },
];

const TOTAL_WEIGHT = WEIGHTED_EVENTS.reduce((sum, item) => sum + item.weight, 0);

function pickWeightedEvent() {
  let roll = Math.random() * TOTAL_WEIGHT;
  for (const item of WEIGHTED_EVENTS) {
    roll -= item.weight;
    if (roll <= 0) return item;
  }
  return WEIGHTED_EVENTS[0];
}

function getPlayers(battingTeam, bowlingTeam, legalBalls, wickets) {
  const batList = (TEAMS[battingTeam] || TEAMS.IND).batters;
  const bowlList = (TEAMS[bowlingTeam] || TEAMS.AUS).bowlers;
  const batter = batList[wickets % batList.length];
  const bowler = bowlList[Math.floor(legalBalls / 6) % bowlList.length];
  return { batter, bowler };
}

function formatOvers(legalBalls) {
  const completedOvers = Math.floor(legalBalls / 6);
  const balls = legalBalls % 6;
  return `${completedOvers}.${balls}`;
}

function calcRunRate(runs, legalBalls) {
  if (legalBalls <= 0) return 0;
  return Number(((runs * 6) / legalBalls).toFixed(2));
}

function getBucket(runsInOver) {
  if (runsInOver <= 5) return "0-5";
  if (runsInOver <= 10) return "6-10";
  return "11+";
}

const BUCKET_ORDER = ["0-5", "6-10", "11+"];

function scorePrediction(predictedBucket, actualBucket) {
  const pIdx = BUCKET_ORDER.indexOf(predictedBucket);
  const aIdx = BUCKET_ORDER.indexOf(actualBucket);
  if (pIdx === -1 || aIdx === -1) return 0;
  const diff = Math.abs(pIdx - aIdx);
  if (diff === 0) return 10;
  if (diff === 1) return 3;
  return 0;
}

function generateFallbackCommentary({ eventType, batter, bowler, runsScored }) {
  switch (eventType) {
    case "dot":
      return `${bowler} keeps it tight, no run taken by ${batter}.`;
    case "4":
      return `FOUR! ${batter} punches ${bowler} cleanly through the gap to the fence.`;
    case "6":
      return `SIX! ${batter} launches ${bowler} deep into the stands!`;
    case "wicket":
      return `WICKET! ${bowler} strikes — ${batter} has to walk back!`;
    case "wide":
      return `Wide ball from ${bowler}, 1 extra added to the total.`;
    default:
      return `${batter} works ${bowler} away for ${runsScored} ${runsScored === 1 ? "run" : "runs"}.`;
  }
}

module.exports = {
  pickWeightedEvent,
  getPlayers,
  formatOvers,
  calcRunRate,
  getBucket,
  scorePrediction,
  generateFallbackCommentary,
};
