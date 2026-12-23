require("dotenv").config();

const config = {
  port: Number(process.env.PORT) || 5000,
  databaseUrl: process.env.DATABASE_URL || "",
  directUrl: process.env.DIRECT_URL || "",
  jwtSecret: process.env.JWT_SECRET || "dev-secret-change-in-production",
  clientOrigin: process.env.CLIENT_ORIGIN || "*",
  ballIntervalMs: Math.min(Number(process.env.BALL_INTERVAL_MS) || 2500, 3000),
  llmApiKey: process.env.LLM_API_KEY || "",
};

module.exports = config;
