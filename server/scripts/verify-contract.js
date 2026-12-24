const WebSocket = require("ws");

const API_BASE = (process.env.API_URL || "http://localhost:5000").replace(/\/$/, "");
const WS_BASE = (process.env.WS_URL || "ws://localhost:5000").replace(/\/$/, "");

function assert(cond, message) {
  if (!cond) throw new Error(`Contract check failed: ${message}`);
}

async function req(path, opts = {}) {
  const res = await fetch(`${API_BASE}${path}`, opts);
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

async function main() {
  console.log(`Verifying contract against ${API_BASE} and ${WS_BASE}...`);

  // 1. Health
  const health = await req("/api/health");
  assert(health.status === 200 && health.body.status === "ok", "GET /api/health");
  console.log("  [OK] GET /api/health");

  // 2. Auth: signup + login + role checks
  const email = `contract_${Date.now()}@krikbuzz.live`;
  const signup = await req("/api/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: "Password@123", name: "Contract Tester" }),
  });
  assert(signup.status === 201 && signup.body.token && signup.body.user.role === "fan", "POST /api/auth/signup");
  const fanToken = signup.body.token;
  console.log("  [OK] POST /api/auth/signup");

  const adminLogin = await req("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "admin@krikbuzz.live", password: "Admin@1234" }),
  });
  assert(adminLogin.status === 200 && adminLogin.body.user.role === "admin", "POST /api/auth/login (admin)");
  const adminToken = adminLogin.body.token;
  console.log("  [OK] POST /api/auth/login (admin)");

  // 3. Matches & Balls
  const matches = await req("/api/matches");
  const demo = matches.body.matches?.find((m) => m.id === "demo");
  assert(matches.status === 200 && demo, "GET /api/matches includes demo");
  const balls = await req("/api/matches/demo/balls?since=0");
  assert(balls.status === 200 && Array.isArray(balls.body.balls), "GET /api/matches/demo/balls?since=0");
  console.log("  [OK] GET /api/matches & /balls?since=0");

  // 4. Admin-only simulate
  const simFan = await req("/api/matches/demo/simulate", {
    method: "POST",
    headers: { Authorization: `Bearer ${fanToken}` },
  });
  assert(simFan.status === 403, "fan blocked from simulate (403)");
  const simAdmin = await req("/api/matches/demo/simulate", {
    method: "POST",
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert(simAdmin.status === 201 && simAdmin.body.ball?.type === "ball", "admin simulate (201)");
  console.log("  [OK] POST /api/matches/demo/simulate (403 fan / 201 admin)");

  // 5. Predictions + duplicate block + leaderboard
  const currentMatch = (await req("/api/matches/demo")).body.match;
  const predInn = currentMatch.innings === 1 && currentMatch.legalBalls >= 24 ? 2 : currentMatch.innings;
  const predOver = predInn > currentMatch.innings ? 1 : Math.min(currentMatch.oversLimit, Math.floor(currentMatch.legalBalls / 6) + 2);
  const predPayload = JSON.stringify({ innings: predInn, over: predOver, bucket: "6-10" });

  const pred1 = await req("/api/matches/demo/predictions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${fanToken}` },
    body: predPayload,
  });
  assert(pred1.status === 201, "POST prediction (201)");
  const predDup = await req("/api/matches/demo/predictions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${fanToken}` },
    body: predPayload,
  });
  assert(predDup.status === 409, "duplicate prediction blocked (409)");
  const lb = await req("/api/matches/demo/leaderboard");
  assert(lb.status === 200 && Array.isArray(lb.body.leaderboard), "GET leaderboard");
  console.log("  [OK] POST /predictions (201, dup 409) & GET /leaderboard");

  // 6. Chat moderation (422) + rate limit (429)
  const modRes = await req("/api/matches/demo/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${fanToken}` },
    body: JSON.stringify({ text: "you are an idiot" }),
  });
  assert(modRes.status === 422, "abusive chat blocked (422)");
  let saw429 = false;
  for (let i = 0; i < 6; i++) {
    const r = await req("/api/matches/demo/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${fanToken}` },
      body: JSON.stringify({ text: `Go team ${i}!` }),
    });
    if (r.status === 429) saw429 = true;
  }
  assert(saw429, "chat rate limit 5/10s returns 429");
  console.log("  [OK] POST /chat (moderation 422 & rate limit 429)");

  // 7. Ask AI (grounded + guardrail refusal)
  const askStats = await req("/api/matches/demo/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question: "Who is the top scorer?" }),
  });
  assert(askStats.status === 200 && typeof askStats.body.answer === "string", "POST /ask stats");
  const askRefuse = await req("/api/matches/demo/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question: "What is the weather at the stadium?" }),
  });
  assert(askRefuse.status === 200 && askRefuse.body.answer.toLowerCase().includes("not available"), "POST /ask guardrail");
  console.log("  [OK] POST /ask (grounded & guardrail refusal)");

  // 8. WebSocket replay ordering
  const latestSeq = currentMatch.lastSeq;
  const sinceSeq = Math.max(0, latestSeq - 2);
  const ws = new WebSocket(`${WS_BASE}/ws?matchId=demo&since=${sinceSeq}`);
  const seqs = [];
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => {
      ws.close();
      resolve();
    }, 4000);
    ws.on("message", (raw) => {
      const msg = JSON.parse(raw.toString());
      if (msg.type === "ball") seqs.push(msg.seq);
      if (seqs.length >= 3) {
        clearTimeout(t);
        ws.close();
        resolve();
      }
    });
    ws.on("error", (err) => {
      clearTimeout(t);
      reject(err);
    });
  });
  assert(seqs.length > 0, "WS received balls");
  assert(seqs.every((s, i) => s > sinceSeq && (i === 0 || s > seqs[i - 1])), "WS replay strictly ordered");
  console.log(`  [OK] WS /ws?matchId=demo&since=${sinceSeq} -> received ${JSON.stringify(seqs)}`);

  console.log("\nALL CONTRACT CHECKS PASSED!");
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
