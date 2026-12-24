const WebSocket = require("ws");

const WS_URL = process.env.WS_URL || "wss://krikbuzz-live-ltzy.onrender.com/ws?matchId=demo";
const CLIENT_COUNT = 50;

async function main() {
  const clients = [];
  const arrivalBySeq = new Map(); // seq -> number[] timestamps

  await Promise.all(
    Array.from({ length: CLIENT_COUNT }, () =>
      new Promise((resolve) => {
        const ws = new WebSocket(WS_URL);
        clients.push(ws);
        ws.on("open", resolve);
        ws.on("error", resolve);
        ws.on("message", (raw) => {
          const msg = JSON.parse(raw.toString());
          if (msg.type === "ball") {
            const list = arrivalBySeq.get(msg.seq) || [];
            list.push(Date.now());
            arrivalBySeq.set(msg.seq, list);
          }
        });
      })
    )
  );

  // Wait for at least 1-2 live deliveries to fan out to all 50 clients
  await new Promise((r) => setTimeout(r, 4500));
  clients.forEach((c) => c.close());

  let best = null;
  for (const [seq, times] of arrivalBySeq.entries()) {
    if (!best || times.length > best.receivedBy) {
      const spreadMs = times.length ? Math.max(...times) - Math.min(...times) : -1;
      best = { seq, receivedBy: times.length, spreadMs };
    }
  }

  console.log(
    JSON.stringify({
      connected: CLIENT_COUNT,
      bestDelivery: best,
      all50Within1s: Boolean(best && best.receivedBy === CLIENT_COUNT && best.spreadMs < 1000),
    })
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
