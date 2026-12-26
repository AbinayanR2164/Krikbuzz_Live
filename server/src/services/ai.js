const config = require("../config/env");

// Small helper to call either Groq (gsk_*) or Gemini (default) with strict timeout
async function callLlm(prompt, { maxTokens = 140, temperature = 0.2, timeoutMs = 4000 } = {}) {
  const apiKey = config.llmApiKey;
  if (!apiKey || apiKey.startsWith("your_")) {
    return null;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    if (apiKey.startsWith("gsk_")) {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "llama-3.1-8b-instant",
          temperature,
          max_tokens: maxTokens,
          messages: [{ role: "user", content: prompt }],
        }),
        signal: controller.signal,
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data?.choices?.[0]?.message?.content?.trim() || null;
    }

    const models = ["gemini-flash-lite-latest", "gemini-3.1-flash-lite", "gemini-flash-latest"];
    for (const model of models) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature, maxOutputTokens: maxTokens },
        }),
        signal: controller.signal,
      });
      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) return text;
      } else {
        console.warn(`[AI] Gemini ${model} HTTP ${res.status}`);
      }
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

// Compute authoritative cricket stats purely from stored ball records
function computeMatchStats(match, balls) {
  const batterMap = new Map();
  const bowlerMap = new Map();
  let fours = 0;
  let sixes = 0;
  let wides = 0;
  let wickets = 0;

  for (const ball of balls) {
    if (!batterMap.has(ball.batter)) {
      batterMap.set(ball.batter, { name: ball.batter, runs: 0, balls: 0, fours: 0, sixes: 0 });
    }
    const bat = batterMap.get(ball.batter);
    if (ball.isLegal) bat.balls += 1;
    if (ball.extraType !== "wide") bat.runs += ball.runsScored;
    if (ball.eventType === "4") {
      bat.fours += 1;
      fours += 1;
    }
    if (ball.eventType === "6") {
      bat.sixes += 1;
      sixes += 1;
    }

    if (!bowlerMap.has(ball.bowler)) {
      bowlerMap.set(ball.bowler, { name: ball.bowler, wickets: 0, runsConceded: 0, legalBalls: 0 });
    }
    const bowl = bowlerMap.get(ball.bowler);
    bowl.runsConceded += ball.runsScored;
    if (ball.isLegal) bowl.legalBalls += 1;
    if (ball.isWicket) {
      bowl.wickets += 1;
      wickets += 1;
    }
    if (ball.extraType === "wide") {
      wides += 1;
    }
  }

  const batters = Array.from(batterMap.values())
    .map((b) => ({
      ...b,
      strikeRate: b.balls > 0 ? Number(((b.runs * 100) / b.balls).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.runs - a.runs || a.balls - b.balls);

  const bowlers = Array.from(bowlerMap.values())
    .map((bw) => ({
      ...bw,
      economy: bw.legalBalls > 0 ? Number(((bw.runsConceded * 6) / bw.legalBalls).toFixed(2)) : 0,
    }))
    .sort((a, b) => b.wickets - a.wickets || a.economy - b.economy);

  return {
    matchId: match.id,
    title: match.title,
    innings: match.innings,
    battingTeam: match.battingTeam,
    bowlingTeam: match.bowlingTeam,
    currentScore: `${match.runs}/${match.wickets}`,
    runs: match.runs,
    wickets: match.wickets,
    overs: `${Math.floor(match.legalBalls / 6)}.${match.legalBalls % 6}`,
    runRate: match.legalBalls > 0 ? Number(((match.runs * 6) / match.legalBalls).toFixed(2)) : 0,
    target: match.target,
    totalDeliveriesStored: balls.length,
    totalFours: fours,
    totalSixes: sixes,
    totalWides: wides,
    totalWicketsStored: wickets,
    topScorer: batters[0] || null,
    topBowler: bowlers[0] || null,
    batters: batters.slice(0, 6),
    bowlers: bowlers.slice(0, 6),
    recentBalls: balls.slice(-6).map((b) => ({
      seq: b.seq,
      over: `${b.over - 1}.${b.ballInOver}`,
      batter: b.batter,
      bowler: b.bowler,
      eventType: b.eventType,
      runsScored: b.runsScored,
    })),
    eventLog: balls
      .filter((b) => b.eventType === "6" || b.eventType === "4" || b.eventType === "wicket")
      .map((b) => ({
        seq: b.seq,
        innings: b.innings,
        over: `${b.over - 1}.${b.ballInOver}`,
        batter: b.batter,
        bowler: b.bowler,
        eventType: b.eventType,
      })),
  };
}

// Strict refusal check for questions outside stored ball data
const UNANSWERABLE_PATTERNS = [
  /\b(weather|rain|temperature|forecast|humidity)\b/i,
  /\b(pitch|stadium|ground|crowd|attendance|ticket|venue|umpire|referee)\b/i,
  /\b(toss|coach|owner|salary|auction|price|jersey|sponsor|net\s+worth|age|height|birthday)\b/i,
  /\b(who\s+will\s+win|predict|next\s+match|tomorrow|yesterday|world\s+cup\s+history)\b/i,
  /\b(president|prime\s+minister|recipe|movie|coding|stock|bitcoin)\b/i,
];

function formatOrdinal(n) {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

function answerOrdinalEvent(q, stats) {
  const ordinalMatch = q.match(/\b(\d+)(?:st|nd|rd|th)\s+(six|sixes|four|fours|wicket|wickets)\b/i);
  if (!ordinalMatch) return null;

  const n = Number.parseInt(ordinalMatch[1], 10);
  const rawKind = ordinalMatch[2].toLowerCase();
  const kind = rawKind.startsWith("six")
    ? "6"
    : rawKind.startsWith("four")
    ? "4"
    : "wicket";
  const kindLabel = kind === "6" ? "six" : kind === "4" ? "four" : "wicket";
  const innFilter = /\b(first|1st|innings\s*1)\b/i.test(q)
    ? 1
    : /\b(second|2nd|innings\s*2)\b/i.test(q)
    ? 2
    : null;

  const events = stats.eventLog.filter(
    (ev) => ev.eventType === kind && (innFilter === null || ev.innings === innFilter)
  );
  const scope = innFilter ? `in Innings ${innFilter}` : "in the stored match data";

  if (n < 1 || events.length < n) {
    return `Only ${events.length} ${
      events.length === 1 ? kindLabel : kindLabel + "s"
    } ${events.length === 1 ? "has" : "have"} been recorded ${scope}, so there is no ${formatOrdinal(
      n
    )} ${kindLabel} yet.`;
  }
  const hit = events[n - 1];
  if (kind === "wicket") {
    return `${hit.bowler} took the ${formatOrdinal(n)} wicket ${scope} (dismissing ${hit.batter} at ${hit.over} ov, seq #${hit.seq}).`;
  }
  return `${hit.batter} hit the ${formatOrdinal(n)} ${kindLabel} ${scope} off ${hit.bowler} at ${hit.over} ov (seq #${hit.seq}).`;
}

function answerGroundedDeterministic(question, stats) {
  const q = question.trim().toLowerCase();

  if (UNANSWERABLE_PATTERNS.some((re) => re.test(q))) {
    return "I can only answer using the stored ball-by-ball data for this match, and that information is not available in the match data.";
  }

  if (stats.totalDeliveriesStored === 0) {
    return "No deliveries have been recorded yet for this match, so I cannot answer that stat yet.";
  }

  const ordinalAns = answerOrdinalEvent(q, stats);
  if (ordinalAns) return ordinalAns;

  if (/\b(top\s+scorer|highest\s+scorer|most\s+runs|leading\s+scorer|who.*scored.*most)\b/i.test(q)) {
    if (!stats.topScorer) return "I don't have enough batter data yet to identify the top scorer.";
    const s = stats.topScorer;
    return `${s.name} is the top scorer in the stored match data with ${s.runs} runs off ${s.balls} balls (${s.fours} fours, ${s.sixes} sixes, SR ${s.strikeRate}).`;
  }

  if (/\b(most\s+wickets|top\s+bowler|best\s+bowler|leading\s+wicket|who.*took.*wicket)\b/i.test(q)) {
    if (!stats.topBowler) return "I don't have enough bowling data yet to identify the top wicket-taker.";
    const bw = stats.topBowler;
    return `${bw.name} leads the bowlers in the stored match data with ${bw.wickets} ${
      bw.wickets === 1 ? "wicket" : "wickets"
    } for ${bw.runsConceded} runs (Econ ${bw.economy}).`;
  }

  if (/\b(six|sixes|6s)\b/i.test(q)) {
    return `There have been ${stats.totalSixes} ${stats.totalSixes === 1 ? "six" : "sixes"} recorded in the stored match data so far.`;
  }

  if (/\b(four|fours|4s|boundar)\b/i.test(q)) {
    return `There have been ${stats.totalFours} ${stats.totalFours === 1 ? "four" : "fours"} and ${stats.totalSixes} ${stats.totalSixes === 1 ? "six" : "sixes"} in the stored match data.`;
  }

  if (/\b(wide|wides|extra|extras)\b/i.test(q)) {
    return `There have been ${stats.totalWides} ${stats.totalWides === 1 ? "wide" : "wides"} recorded in the stored match data.`;
  }

  // Specific player lookup (matches last name or full name, e.g., "Kohli", "Bumrah", "R. Sharma")
  const matchedBatter = stats.batters.find((b) => {
    const lower = b.name.toLowerCase();
    const last = lower.split(".").pop().trim();
    return q.includes(lower) || (last.length >= 4 && q.includes(last));
  });
  const matchedBowler = stats.bowlers.find((bw) => {
    const lower = bw.name.toLowerCase();
    const last = lower.split(".").pop().trim();
    return q.includes(lower) || (last.length >= 4 && q.includes(last));
  });

  if (matchedBatter && /\b(run|runs|score|scored|batting|bat|sr|strike|four|fours|six|sixes|ball|balls)\b/i.test(q)) {
    return `${matchedBatter.name} has scored ${matchedBatter.runs} runs off ${matchedBatter.balls} balls (${matchedBatter.fours} fours, ${matchedBatter.sixes} sixes, SR ${matchedBatter.strikeRate}) in the stored match data.`;
  }
  if (matchedBowler && /\b(wicket|wickets|bowl|bowled|bowling|economy|econ|conced|over|overs|figure)\b/i.test(q)) {
    return `${matchedBowler.name} has taken ${matchedBowler.wickets} ${
      matchedBowler.wickets === 1 ? "wicket" : "wickets"
    } for ${matchedBowler.runsConceded} runs (Econ ${matchedBowler.economy}) in the stored match data.`;
  }
  if (matchedBatter) {
    return `${matchedBatter.name}: ${matchedBatter.runs} runs off ${matchedBatter.balls} balls (${matchedBatter.fours} fours, ${matchedBatter.sixes} sixes, SR ${matchedBatter.strikeRate}).`;
  }
  if (matchedBowler) {
    return `${matchedBowler.name}: ${matchedBowler.wickets} ${
      matchedBowler.wickets === 1 ? "wicket" : "wickets"
    } for ${matchedBowler.runsConceded} runs (Econ ${matchedBowler.economy}).`;
  }

  // Last ball / recent delivery summary
  if (/\b(last\s+ball|latest\s+ball|previous\s+ball|recent|just\s+happened)\b/i.test(q)) {
    const lb = stats.recentBalls[stats.recentBalls.length - 1];
    if (lb) {
      return `Last ball (${lb.over}): ${lb.bowler} to ${lb.batter} — ${lb.eventType} (${lb.runsScored} ${
        lb.runsScored === 1 ? "run" : "runs"
      }). ${stats.battingTeam} are ${stats.currentScore} (${stats.overs} ov).`;
    }
  }

  // Match summary / situation / who is winning
  if (/\b(summary|summarize|situation|update|winning|ahead|chase|how.*going|match\s+status|state)\b/i.test(q)) {
    const targetText = stats.target
      ? ` Chasing ${stats.target}, they need ${Math.max(0, stats.target - stats.runs)} more runs.`
      : "";
    const topBat = stats.topScorer ? ` Top scorer: ${stats.topScorer.name} (${stats.topScorer.runs}).` : "";
    const topBowl = stats.topBowler ? ` Top bowler: ${stats.topBowler.name} (${stats.topBowler.wickets} wkts).` : "";
    return `${stats.battingTeam} are ${stats.currentScore} in ${stats.overs} overs (Innings ${stats.innings}, CRR ${stats.runRate}).${targetText}${topBat}${topBowl}`;
  }

  // Batter / bowler list questions
  if (/\b(who.*bat|batters|batsmen|batting\s+card)\b/i.test(q)) {
    const list = stats.batters.slice(0, 4).map((b) => `${b.name} ${b.runs}(${b.balls})`).join(", ");
    return list ? `Top batters in stored data: ${list}.` : "No batting data yet.";
  }
  if (/\b(who.*bowl|bowlers|bowling\s+card)\b/i.test(q)) {
    const list = stats.bowlers.slice(0, 4).map((bw) => `${bw.name} ${bw.wickets}/${bw.runsConceded}`).join(", ");
    return list ? `Top bowlers in stored data: ${list}.` : "No bowling data yet.";
  }

  if (/\b(score|overs|run\s+rate|crr|target|status|standing)\b/i.test(q)) {
    const targetPart = stats.target ? ` Target is ${stats.target}.` : "";
    return `${stats.battingTeam} are currently ${stats.currentScore} in ${stats.overs} overs (Innings ${stats.innings}, CRR ${stats.runRate}).${targetPart}`;
  }

  if (/\b(wicket|wickets|out)\b/i.test(q)) {
    return `${stats.battingTeam} have lost ${stats.wickets} ${stats.wickets === 1 ? "wicket" : "wickets"} in the current innings (${stats.totalWicketsStored} total wickets in stored data).`;
  }

  return "I don't have enough specific data in this match's stored records to answer that reliably. Try asking about the score, top scorer, top bowler, fours, sixes, or wickets.";
}

async function askTheMatch(question, match, balls) {
  const stats = computeMatchStats(match, balls);

  // Hard refusal before calling any LLM so out-of-scope prompts never hallucinate
  if (UNANSWERABLE_PATTERNS.some((re) => re.test(question))) {
    return {
      answer:
        "I can only answer using the stored ball-by-ball data for this match, and that information is not available in the match data.",
      grounded: true,
      source: "guardrail",
    };
  }

  // Exact deterministic answer for ordinal event lookups (1st/2nd/3rd six, four, wicket)
  const ordinalAns = answerOrdinalEvent(question.trim().toLowerCase(), stats);
  if (ordinalAns) {
    return {
      answer: ordinalAns,
      grounded: true,
      source: "grounded-event-log",
    };
  }

  const prompt = [
    "You are Krikbuzz Live's cricket analyst.",
    "STRICT RULES:",
    "1. Answer in 1-2 short sentences using ONLY the JSON match data below.",
    "2. NEVER invent a number, player, venue, weather, or fact not in the JSON.",
    "3. If the JSON data cannot answer the question, reply exactly: 'I cannot answer that from the stored match data.'",
    `Question: ${JSON.stringify(question)}`,
    `Match JSON: ${JSON.stringify(stats)}`,
  ].join("\n");

  const llmAnswer = await callLlm(prompt, { maxTokens: 120, temperature: 0, timeoutMs: 4500 });
  if (llmAnswer) {
    return { answer: llmAnswer, grounded: true, source: config.llmApiKey.startsWith("gsk_") ? "groq" : "gemini" };
  }

  return {
    answer: answerGroundedDeterministic(question, stats),
    grounded: true,
    source: "grounded-stats",
  };
}

// Async non-blocking 1-line ball commentary (never blocks live feed!)
async function generateAiBallCommentary(ballPayload) {
  const prompt = [
    "Write EXACTLY ONE energetic cricket commentary line (max 18 words).",
    "Use ONLY the provided ball data. Do NOT invent stadium, weather, or prior stats.",
    `Ball data: ${JSON.stringify({
      over: `${ballPayload.over - 1}.${ballPayload.ballInOver}`,
      batter: ballPayload.batter,
      bowler: ballPayload.bowler,
      eventType: ballPayload.eventType,
      runsScored: ballPayload.runsScored,
      score: ballPayload.score,
    })}`,
  ].join("\n");

  const text = await callLlm(prompt, { maxTokens: 50, temperature: 0.4, timeoutMs: 3000 });
  if (!text) return null;
  // Ensure strictly 1 clean line
  return text.replace(/\r?\n+/g, " ").replace(/^["']|["']$/g, "").trim();
}

// G2: AI innings summary with 3 factual highlights when an innings ends
async function generateInningsSummary(match, innings, inningsBalls) {
  const stats = computeMatchStats(match, inningsBalls);
  const lastScore = inningsBalls.length > 0 ? inningsBalls[inningsBalls.length - 1] : null;
  const totalScore = lastScore ? `${lastScore.totalRuns}/${lastScore.totalWickets} (${lastScore.totalOvers} ov)` : "0/0";

  const fallbackHighlights = [
    `${stats.battingTeam} posted ${totalScore} in Innings ${innings}.`,
    stats.topScorer
      ? `Top scorer: ${stats.topScorer.name} with ${stats.topScorer.runs} (${stats.topScorer.balls}b, ${stats.topScorer.fours}x4, ${stats.topScorer.sixes}x6).`
      : `Total boundaries hit: ${stats.totalFours} fours and ${stats.totalSixes} sixes.`,
    stats.topBowler
      ? `Best bowling: ${stats.topBowler.name} took ${stats.topBowler.wickets} wicket(s) for ${stats.topBowler.runsConceded} runs.`
      : `Total extras: ${stats.totalWides} wides recorded.`,
  ];

  const prompt = [
    "Return ONLY a JSON array of exactly 3 short factual highlights (strings) summarizing this cricket innings.",
    "Use ONLY the JSON data below. NEVER invent facts or numbers.",
    `Innings ${innings} score: ${totalScore}`,
    `Stats: ${JSON.stringify(stats)}`,
  ].join("\n");

  const raw = await callLlm(prompt, { maxTokens: 160, temperature: 0.1, timeoutMs: 4500 });
  if (raw) {
    try {
      const matchJson = raw.match(/\[[\s\S]*\]/);
      if (matchJson) {
        const arr = JSON.parse(matchJson[0]);
        if (Array.isArray(arr) && arr.length === 3 && arr.every((x) => typeof x === "string")) {
          return arr;
        }
      }
    } catch {
      // Fall back to deterministic factual highlights
    }
  }

  return fallbackHighlights;
}

module.exports = {
  computeMatchStats,
  answerGroundedDeterministic,
  askTheMatch,
  generateAiBallCommentary,
  generateInningsSummary,
};
