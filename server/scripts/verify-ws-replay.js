const WebSocket = require("ws");

const API_BASE = process.env.API_URL || "http://localhost:5000";
const WS_BASE = process.env.WS_URL || "ws://localhost:5000";

async function main() {
  const res = await fetch(`${API_BASE}/api/matches/demo`);
  if (!res.ok) throw new Error(`Failed to fetch match: ${res.status}`);
  const { match } = await res.json();

  const sinceSeq = Math.max(0, match.lastSeq - 2);
  const wsUrl = `${WS_BASE}/ws?matchId=demo&since=${sinceSeq}`;
  const ws = new WebSocket(wsUrl);
  const received = [];

  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      ws.close();
      resolve();
    }, 6500);

    ws.on("message", (raw) => {
      const msg = JSON.parse(raw.toString());
      if (msg.type === "ball") {
        received.push(msg.seq);
      }
      if (received.length >= 4) {
        clearTimeout(timeout);
        ws.close();
        resolve();
      }
    });

    ws.on("error", (err) => {
      clearTimeout(timeout);
      reject(err);
    });
  });

  const strictlyIncreasing = received.every((seq, i) => i === 0 || seq > received[i - 1]);
  const allAfterSince = received.every((seq) => seq > sinceSeq);

  console.log(
    JSON.stringify({
      matchLastSeq: match.lastSeq,
      sinceSeq,
      received,
      strictlyIncreasing,
      allAfterSince,
    })
  );

  if (!received.length || !strictlyIncreasing || !allAfterSince) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
