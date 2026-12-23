const http = require("http");
const express = require("express");
const cors = require("cors");
const config = require("./config/env");
const prisma = require("./config/db");
const authRoutes = require("./routes/auth");
const matchesRoutes = require("./routes/matches");
const { errorHandler } = require("./middleware/auth");
const { attachWebSocketHub } = require("./ws/hub");
const { startDemoSimulator, stopDemoSimulator } = require("./simulator/ballSimulator");

const app = express();

app.use(
  cors({
    origin: config.clientOrigin === "*" ? true : config.clientOrigin.split(","),
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));

// Required contract health endpoint
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/matches", matchesRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: "Route not found" });
});

app.use(errorHandler);

const server = http.createServer(app);
attachWebSocketHub(server);

async function boot() {
  server.listen(config.port, () => {
    console.log(`[Server] Krikbuzz Live API running on http://localhost:${config.port}`);
  });

  if (!config.databaseUrl) {
    console.warn(
      "[DB] DATABASE_URL is not set in server/.env yet — skipping demo simulator startup."
    );
    return;
  }

  try {
    await prisma.$connect();
    console.log("[DB] Connected to PostgreSQL (Neon)");
    startDemoSimulator();
  } catch (err) {
    console.error("[DB] Connection failed:", err.message);
  }
}

process.on("SIGINT", async () => {
  stopDemoSimulator();
  await prisma.$disconnect();
  server.close(() => process.exit(0));
});

process.on("SIGTERM", async () => {
  stopDemoSimulator();
  await prisma.$disconnect();
  server.close(() => process.exit(0));
});

boot();
