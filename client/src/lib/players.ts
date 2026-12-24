import type { BallMessage } from "../types";

export interface PlayerMeta {
  name: string;
  team: string;
  role: string;
  battingStyle: string;
  bowlingStyle: string;
}

export interface PlayerMatchStats {
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  wickets: number;
  runsConceded: number;
  legalBallsBowled: number;
  oversBowled: string;
  economy: number;
}

const PLAYER_DIRECTORY: Record<string, PlayerMeta> = {
  "R. Sharma": { name: "R. Sharma", team: "IND", role: "Opening Batter", battingStyle: "Right-handed Bat", bowlingStyle: "Right-arm Offbreak" },
  "V. Kohli": { name: "V. Kohli", team: "IND", role: "Top-order Batter", battingStyle: "Right-handed Bat", bowlingStyle: "Right-arm Medium" },
  "S. Gill": { name: "S. Gill", team: "IND", role: "Top-order Batter", battingStyle: "Right-handed Bat", bowlingStyle: "Right-arm Offbreak" },
  "S. Yadav": { name: "S. Yadav", team: "IND", role: "Middle-order Batter", battingStyle: "Right-handed Bat", bowlingStyle: "Right-arm Offbreak" },
  "H. Pandya": { name: "H. Pandya", team: "IND", role: "All-rounder", battingStyle: "Right-handed Bat", bowlingStyle: "Right-arm Fast-medium" },
  "R. Jadeja": { name: "R. Jadeja", team: "IND", role: "All-rounder", battingStyle: "Left-handed Bat", bowlingStyle: "Slow Left-arm Orthodox" },
  "J. Bumrah": { name: "J. Bumrah", team: "IND", role: "Fast Bowler", battingStyle: "Right-handed Bat", bowlingStyle: "Right-arm Fast" },
  "M. Shami": { name: "M. Shami", team: "IND", role: "Fast Bowler", battingStyle: "Right-handed Bat", bowlingStyle: "Right-arm Fast" },
  "M. Siraj": { name: "M. Siraj", team: "IND", role: "Fast Bowler", battingStyle: "Right-handed Bat", bowlingStyle: "Right-arm Fast" },
  "A. Singh": { name: "A. Singh", team: "IND", role: "Fast Bowler", battingStyle: "Left-handed Bat", bowlingStyle: "Left-arm Medium-fast" },
  "K. Yadav": { name: "K. Yadav", team: "IND", role: "Wrist Spinner", battingStyle: "Left-handed Bat", bowlingStyle: "Left-arm Wrist-spin" },

  "D. Warner": { name: "D. Warner", team: "AUS", role: "Opening Batter", battingStyle: "Left-handed Bat", bowlingStyle: "Right-arm Legbreak" },
  "T. Head": { name: "T. Head", team: "AUS", role: "Opening Batter", battingStyle: "Left-handed Bat", bowlingStyle: "Right-arm Offbreak" },
  "S. Smith": { name: "S. Smith", team: "AUS", role: "Top-order Batter", battingStyle: "Right-handed Bat", bowlingStyle: "Right-arm Legbreak" },
  "M. Marsh": { name: "M. Marsh", team: "AUS", role: "All-rounder", battingStyle: "Right-handed Bat", bowlingStyle: "Right-arm Medium" },
  "G. Maxwell": { name: "G. Maxwell", team: "AUS", role: "All-rounder", battingStyle: "Right-handed Bat", bowlingStyle: "Right-arm Offbreak" },
  "P. Cummins": { name: "P. Cummins", team: "AUS", role: "Fast Bowler", battingStyle: "Right-handed Bat", bowlingStyle: "Right-arm Fast" },
  "M. Starc": { name: "M. Starc", team: "AUS", role: "Fast Bowler", battingStyle: "Left-handed Bat", bowlingStyle: "Left-arm Fast" },
  "J. Hazlewood": { name: "J. Hazlewood", team: "AUS", role: "Fast Bowler", battingStyle: "Left-handed Bat", bowlingStyle: "Right-arm Fast-medium" },
  "A. Zampa": { name: "A. Zampa", team: "AUS", role: "Leg Spinner", battingStyle: "Right-handed Bat", bowlingStyle: "Right-arm Legbreak" },
  "C. Green": { name: "C. Green", team: "AUS", role: "All-rounder", battingStyle: "Right-handed Bat", bowlingStyle: "Right-arm Fast-medium" },
};

export function getPlayerMeta(name: string): PlayerMeta {
  return (
    PLAYER_DIRECTORY[name] || {
      name,
      team: "IND",
      role: "Squad Player",
      battingStyle: "Right-handed Bat",
      bowlingStyle: "Right-arm Medium",
    }
  );
}

export function computePlayerStats(name: string, balls: BallMessage[]): PlayerMatchStats {
  let runs = 0;
  let faced = 0;
  let fours = 0;
  let sixes = 0;
  let wickets = 0;
  let runsConceded = 0;
  let legalBallsBowled = 0;

  for (const ball of balls) {
    if (ball.batter === name) {
      if (ball.isLegal) faced += 1;
      if (ball.extraType !== "wide") runs += ball.runsScored;
      if (ball.eventType === "4") fours += 1;
      if (ball.eventType === "6") sixes += 1;
    }
    if (ball.bowler === name) {
      runsConceded += ball.runsScored;
      if (ball.isLegal) legalBallsBowled += 1;
      if (ball.isWicket) wickets += 1;
    }
  }

  return {
    runs,
    balls: faced,
    fours,
    sixes,
    strikeRate: faced > 0 ? Number(((runs * 100) / faced).toFixed(1)) : 0,
    wickets,
    runsConceded,
    legalBallsBowled,
    oversBowled: `${Math.floor(legalBallsBowled / 6)}.${legalBallsBowled % 6}`,
    economy:
      legalBallsBowled > 0 ? Number(((runsConceded * 6) / legalBallsBowled).toFixed(2)) : 0,
  };
}
