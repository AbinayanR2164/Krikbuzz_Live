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
      if (!res.ok) {
        console.warn(`[AI] Groq request failed with HTTP ${res.status}`);
        return null;
      }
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
        if ([400, 401, 403, 429].includes(res.status)) break;
      }
    }
    return null;
  } catch (err) {
    console.warn(`[AI] ${apiKey.startsWith("gsk_") ? "Groq" : "Gemini"} request failed (${err.name || "request error"})`);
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
  /\b(last|previous|prior|earlier)\s+(match|game|fixture)\b/i,
  /\b(previous|prior|earlier)\s+(tournament|series)\b/i,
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
  const ordinalMatch = q.match(/\b(\d+)(?:st|nd|rd|th)\s+(six|sixes|four|fours|wicket|wickets)\b/i)
    || q.match(/\b(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)\s+(six|sixes|four|fours|wicket|wickets)\b/i);
  if (!ordinalMatch) return null;

  const ordinalNumbers = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10 };
  const n = Number.parseInt(ordinalMatch[1], 10) || ordinalNumbers[ordinalMatch[1].toLowerCase()];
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
    const pluralKind = kind === "6" ? "sixes" : kind === "4" ? "fours" : "wickets";
    return `Only ${events.length} ${
      events.length === 1 ? kindLabel : pluralKind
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

  if (/\b(top\s+scorer|highest\s+scorer|highest\s+score|most\s+runs|leading\s+scorer|top\s+batter|best\s+scorer|who.*scored.*most|batter.*highest.*score)\b/i.test(q)) {
    if (!stats.topScorer) return "I don't have enough batter data yet to identify the top scorer.";
    const s = stats.topScorer;
    const fours = `${s.fours} ${s.fours === 1 ? "four" : "fours"}`;
    const sixes = `${s.sixes} ${s.sixes === 1 ? "six" : "sixes"}`;
    return `${s.name} is the top scorer in the stored match data with ${s.runs} runs off ${s.balls} balls (${fours}, ${sixes}, SR ${s.strikeRate}).`;
  }

  if (/\b(most\s+wickets|top\s+bowler|best\s+bowler|leading\s+wicket|who.*took.*wicket)\b/i.test(q)) {
    if (!stats.topBowler) return "I don't have enough bowling data yet to identify the top wicket-taker.";
    const bw = stats.topBowler;
    return `${bw.name} leads the bowlers in the stored match data with ${bw.wickets} ${
      bw.wickets === 1 ? "wicket" : "wickets"
    } for ${bw.runsConceded} runs (Econ ${bw.economy}).`;
  }

  const asksFours = /\b(four|fours|4s|4)\b/i.test(q);
  const asksSixes = /\b(six|sixes|6s|6)\b/i.test(q);
  const namesBatter = stats.batters.some((b) => {
    const fullName = b.name.toLowerCase();
    const surname = fullName.split(".").pop().trim();
    return q.includes(fullName) || (surname.length >= 4 && q.includes(surname));
  });
  if (!namesBatter && asksFours && asksSixes) {
    return `There have been ${stats.totalFours} ${stats.totalFours === 1 ? "four" : "fours"} and ${stats.totalSixes} ${stats.totalSixes === 1 ? "six" : "sixes"} in the stored match data.`;
  }

  if (!namesBatter && asksSixes) {
    return `There have been ${stats.totalSixes} ${stats.totalSixes === 1 ? "six" : "sixes"} recorded in the stored match data so far.`;
  }

  if (!namesBatter && /\b(four|fours|4s|4|boundar)\b/i.test(q)) {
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

const QUESTION_INTENTS = new Set([
  "top_scorer", "top_bowler", "fours", "sixes", "boundaries", "score",
  "last_ball", "summary", "wickets", "batters", "bowlers", "player_batting",
  "player_bowling", "ordinal_event", "unsupported",
]);

async function classifyMatchQuestion(question, stats, llmCall = callLlm) {
  const playerNames = [...new Set([
    ...stats.batters.map((player) => player.name),
    ...stats.bowlers.map((player) => player.name),
  ])];
  const prompt = [
    "Classify this question about a live cricket scorecard.",
    "Return ONLY JSON: {\"intent\": string, \"playerName\": string|null, \"eventKind\": \"four\"|\"six\"|\"wicket\"|null, \"ordinal\": integer|null, \"innings\": 1|2|null}.",
    `intent must be one of: ${Array.from(QUESTION_INTENTS).join(", ")}.`,
    "Use playerName exactly as it appears in the allowed player list. Choose unsupported when the scorecard cannot answer.",
    `Allowed players: ${JSON.stringify(playerNames)}`,
    `Current innings: ${stats.innings}`,
    `Question: ${JSON.stringify(question)}`,
  ].join("\n");
  const raw = await llmCall(prompt, { maxTokens: 100, temperature: 0, timeoutMs: 3500 });
  if (!raw) return null;
  try {
    const json = raw.match(/\{[\s\S]*\}/)?.[0];
    if (!json) return null;
    const intent = JSON.parse(json);
    if (!QUESTION_INTENTS.has(intent.intent)) return null;
    return intent;
  } catch {
    console.warn("[AI] Question classifier returned invalid JSON");
    return null;
  }
}

function answerClassifiedQuestion(intent, stats) {
  const canonicalQuestions = {
    top_scorer: "Who is the top scorer?",
    top_bowler: "Who took the most wickets?",
    fours: "How many fours?",
    sixes: "How many sixes?",
    boundaries: "How many fours and sixes?",
    score: "What is the current score?",
    last_ball: "What happened on the last ball?",
    summary: "Summarize the match situation",
    wickets: "How many wickets?",
    batters: "Who are the batters?",
    bowlers: "Who are the bowlers?",
  };
  if (intent.intent === "ordinal_event") {
    const ordinal = Number(intent.ordinal);
    const kind = intent.eventKind;
    const innings = intent.innings === 1 || intent.innings === 2 ? ` innings ${intent.innings}` : "";
    if (!Number.isInteger(ordinal) || ordinal < 1 || ordinal > 100 || !["four", "six", "wicket"].includes(kind)) return null;
    return answerOrdinalEvent(`${ordinal}th ${kind}${innings}`, stats);
  }
  if (intent.intent === "player_batting" || intent.intent === "player_bowling") {
    const list = intent.intent === "player_batting" ? stats.batters : stats.bowlers;
    const player = list.find((item) => item.name.toLowerCase() === String(intent.playerName || "").toLowerCase());
    if (!player) return null;
    if (intent.intent === "player_batting") {
      const fours = `${player.fours} ${player.fours === 1 ? "four" : "fours"}`;
      const sixes = `${player.sixes} ${player.sixes === 1 ? "six" : "sixes"}`;
      return `${player.name} has scored ${player.runs} runs off ${player.balls} balls (${fours}, ${sixes}, SR ${player.strikeRate}) in the stored match data.`;
    }
    return `${player.name} has taken ${player.wickets} ${player.wickets === 1 ? "wicket" : "wickets"} for ${player.runsConceded} runs (Econ ${player.economy}) in the stored match data.`;
  }
  const normalized = canonicalQuestions[intent.intent];
  return normalized ? answerGroundedDeterministic(normalized, stats) : null;
}

function getQuestionInnings(question) {
  if (/\b(first|1st)\s+innings\b|\binnings?\s*1\b/i.test(question)) return 1;
  if (/\b(second|2nd)\s+innings\b|\binnings?\s*2\b/i.test(question)) return 2;
  return null;
}

function statsForQuestion(match, balls, question) {
  const innings = getQuestionInnings(question);
  if (!innings) return computeMatchStats(match, balls);
  const inningsBalls = balls.filter((ball) => ball.innings === innings);
  const lastBall = inningsBalls[inningsBalls.length - 1];
  const [overs = 0, remainingBalls = 0] = (lastBall?.totalOvers || "0.0").split(".").map(Number);
  const battingTeam = innings === 1 ? (match.teamA || match.battingTeam) : (match.teamB || match.battingTeam);
  return computeMatchStats({
    ...match,
    innings,
    battingTeam,
    runs: lastBall?.totalRuns || 0,
    wickets: lastBall?.totalWickets || 0,
    legalBalls: overs * 6 + remainingBalls,
    target: innings === 2 ? match.target : null,
  }, inningsBalls);
}

async function askTheMatch(question, match, balls, { classifier = classifyMatchQuestion } = {}) {
  const stats = statsForQuestion(match, balls, question);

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

  // Resolve known questions locally first; use Gemini only to map unfamiliar
  // wording to a supported scorecard intent. All answer facts still come from DB.
  const directAnswer = answerGroundedDeterministic(question, stats);
  if (!directAnswer.startsWith("I don't have enough specific data")) {
    return { answer: directAnswer, grounded: true, source: "grounded-stats" };
  }

  const intent = await classifier(question, stats);
  const classifiedAnswer = intent && answerClassifiedQuestion(intent, stats);
  if (classifiedAnswer) {
    return {
      answer: classifiedAnswer,
      grounded: true,
      source: config.llmApiKey.startsWith("gsk_") ? "groq-grounded" : "gemini-grounded",
    };
  }

  return {
    answer: directAnswer,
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
  const line = text.replace(/\r?\n+/g, " ").replace(/^["']|["']$/g, "").trim();
  const wordCount = line.split(/\s+/).filter(Boolean).length;
  const hasPlayers = [ballPayload.batter, ballPayload.bowler].every((name) =>
    line.toLowerCase().includes(String(name).toLowerCase())
  );
  const allowedNumbers = new Set([
    String(ballPayload.over - 1), String(ballPayload.ballInOver), String(ballPayload.runsScored),
    ...Object.values(ballPayload.score || {}).map(String),
  ]);
  const numbers = line.match(/\b\d+(?:\.\d+)?\b/g) || [];
  if (!line || wordCount > 18 || !hasPlayers || numbers.some((n) => !allowedNumbers.has(n))) return null;
  return line;
}

// G2: AI innings summary with 3 factual highlights when an innings ends
async function generateInningsSummary(match, innings, inningsBalls) {
  const lastScore = inningsBalls.length > 0 ? inningsBalls[inningsBalls.length - 1] : null;
  const totalScore = lastScore ? `${lastScore.totalRuns}/${lastScore.totalWickets} (${lastScore.totalOvers} ov)` : "0/0";
  const [completedOvers = 0, remainingBalls = 0] = (lastScore?.totalOvers || "0.0").split(".").map(Number);
  const inningsMatch = {
    ...match,
    innings,
    runs: lastScore?.totalRuns || 0,
    wickets: lastScore?.totalWickets || 0,
    legalBalls: completedOvers * 6 + remainingBalls,
  };
  const stats = computeMatchStats(inningsMatch, inningsBalls);

  const fallbackHighlights = [
    `${stats.battingTeam} posted ${totalScore} in Innings ${innings}.`,
    stats.topScorer
      ? `Top scorer: ${stats.topScorer.name} with ${stats.topScorer.runs} (${stats.topScorer.balls}b, ${stats.topScorer.fours}x4, ${stats.topScorer.sixes}x6).`
      : `Total boundaries hit: ${stats.totalFours} fours and ${stats.totalSixes} sixes.`,
    stats.topBowler
      ? `Best bowling: ${stats.topBowler.name} took ${stats.topBowler.wickets} wicket(s) for ${stats.topBowler.runsConceded} runs.`
      : `Total extras: ${stats.totalWides} wides recorded.`,
  ];

  const highlights = {
    score: fallbackHighlights[0],
    top_scorer: stats.topScorer ? fallbackHighlights[1] : null,
    best_bowler: stats.topBowler ? fallbackHighlights[2] : null,
    boundaries: `${stats.totalFours} fours and ${stats.totalSixes} sixes were hit in the innings.`,
    wides: `${stats.totalWides} wides were recorded in the innings.`,
  };
  const usableKinds = Object.keys(highlights).filter((kind) => highlights[kind]);
  const prompt = [
    "Choose exactly 3 distinct highlight kinds for this completed cricket innings.",
    `Return ONLY a JSON array using these kinds: ${usableKinds.join(", ")}.`,
    "Do not write highlight text or add any numbers; the server will render the selected facts.",
    `Innings ${innings} score: ${totalScore}`,
    `Stats: ${JSON.stringify(stats)}`,
  ].join("\n");

  const raw = await callLlm(prompt, { maxTokens: 160, temperature: 0.1, timeoutMs: 4500 });
  if (raw) {
    try {
      const matchJson = raw.match(/\[[\s\S]*\]/);
      if (matchJson) {
        const arr = JSON.parse(matchJson[0]);
        if (
          Array.isArray(arr) && arr.length === 3 &&
          arr.every((kind) => typeof kind === "string" && highlights[kind]) &&
          new Set(arr).size === 3
        ) {
          return arr.map((kind) => highlights[kind]);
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
  answerClassifiedQuestion,
  classifyMatchQuestion,
  statsForQuestion,
  askTheMatch,
  generateAiBallCommentary,
  generateInningsSummary,
};
