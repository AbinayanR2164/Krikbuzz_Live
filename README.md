# Krikbuzz Live

A real-time, mobile-first live cricket match centre with AI commentary, over predictions, leaderboard, fan chat, and grounded **"Ask the match"** Q&A.

Built for the **AccioJob Full Stack Developer — Build** challenge.

---

## Live Architecture Highlights
- **Always-live `demo` match:** Built-in ball simulator emits 1 delivery every **2.5 seconds**, looping Innings 1 → Innings 2 → fresh reset forever with strictly increasing `seq`.
- **Native WebSocket Hub (`/ws`):** Broadcasts every ball as raw JSON (`"type": "ball"`, `"seq"`) with **replay buffering** so reconnecting clients receive every missed ball **in order before live ones** with zero duplicates.
- **Persistent Storage:** **Neon PostgreSQL + Prisma** with database-level unique constraints on `(matchId, seq)` and `(userId, matchId, innings, over)`.
- **Predictions & Leaderboard:** Over-level predictions (`0-5`, `6-10`, `11+`) locked once the over starts, scored automatically when the over ends (`10` exact / `3` adjacent).
- **Fan Chat:** Realtime chat with a **5 messages / 10s** sliding-window rate limit (`HTTP 429`) and moderation (`HTTP 422`); when a configured moderation provider is unavailable, chat returns `HTTP 503` rather than accepting an unchecked message.
- **AI Features:** Non-blocking one-line commentary requests for every ball, grounded **"Ask the match"** Q&A where Gemini/Groq classifies wording and the server supplies database-backed facts, and **G2** innings summaries with model-selected, server-rendered highlights.

---

## Required API & WebSocket Contract

| Method / Protocol | Endpoint | Auth | Notes |
|---|---|---|---|
| `GET` | `/api/health` | Public | Returns `{ "status": "ok" }` |
| `POST` | `/api/auth/signup` | Public | `{ email, password, name }` → `{ token, user }` (role: `fan`) |
| `POST` | `/api/auth/login` | Public | `{ email, password }` → `{ token, user }` (Bearer JWT) |
| `GET` | `/api/auth/me` | Bearer | Returns authenticated user profile & role |
| `GET` | `/api/matches` | Public | Lists matches including always-live `demo` |
| `GET` | `/api/matches/:id` | Public | Current scoreboard snapshot |
| `GET` | `/api/matches/:id/balls?since=<seq>` | Public | Returns `{ "balls": [...] }` after `seq` |
| `WS` | `/ws?matchId=<id>&since=<seq>` | Public | Replays missed balls in order, then streams live `{ type: "ball", seq }` |
| `POST` | `/api/matches/:id/predictions` | Bearer | `{ innings, over, bucket }` (`0-5` \| `6-10` \| `11+`) |
| `GET` | `/api/matches/:id/predictions` | Bearer | Logged-in user's predictions & scores |
| `GET` | `/api/matches/:id/leaderboard` | Public | Ranked fan leaderboard |
| `GET` | `/api/matches/:id/chat` | Public | Recent non-flagged fan chat history |
| `POST` | `/api/matches/:id/chat` | Bearer | `{ text }` — 5/10s rate limit (`429`), moderation (`422`) |
| `POST` | `/api/matches/:id/ask` | Public | `{ question }` → `{ answer, grounded, source }` |
| `GET` | `/api/matches/:id/summaries` | Public | G2 innings summaries (3 highlights) |
| `POST` | `/api/matches/:id/simulate` | **Admin** | Simulates 1 delivery (`403` for `fan`) |

---

## Test Logins (Seeded)

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@krikbuzz.live` | `Admin@1234` |
| **Fan** | `fan@krikbuzz.live` | `Fan@1234` |

---

## Local Setup

### 1. Environment Variables
Copy the example files (never commit real `.env` files):
- Backend: [`server/.env.example`](server/.env.example) → `server/.env`
- Frontend: [`client/.env.example`](client/.env.example) → `client/.env`

### 2. Backend (`server/`)
```bash
cd server
npm install
npm run prisma:push
npm run prisma:seed
npm run dev
```
Runs at `http://localhost:5000` (WS at `ws://localhost:5000/ws`).

### 3. Frontend (`client/`)
```bash
cd client
npm install
npm run dev
```
Runs at `http://localhost:5173`.

### 4. Tests & Contract Verification
```bash
# Unit tests (20 tests: cricket math, rate limit, moderation, AI stats & guardrails)
cd server && npm test

# Live WS replay verifier
cd server && node scripts/verify-ws-replay.js

# End-to-end contract verifier (works against local or live deployed URLs)
cd server && API_URL=https://your-api.onrender.com WS_URL=wss://your-api.onrender.com node scripts/verify-contract.js
```

---

## Deployment

- **Database:** Neon PostgreSQL (`DATABASE_URL` pooled + `DIRECT_URL` direct)
- **Backend + WS + Simulator:** Render (uses [`server/render.yaml`](server/render.yaml)) — hosted as a persistent Node web service so WebSockets and the 2.5s ball simulator stay alive continuously.
- **Frontend:** Vercel (uses [`client/vercel.json`](client/vercel.json)) with `VITE_API_URL` and `VITE_WS_URL` pointing to the Render service.

---

## Feature Status

| Requirement | Status |
|---|---|
| **M1** Auth & roles (`fan` / `admin` enforced server-side) | ✅ Complete |
| **M2** Live feed with sequenced balls, correct overs & run rate | ✅ Complete |
| **M3** Native WS fan-out + zero-miss reconnect replay (`since=<seq>`) | ✅ Complete |
| **M4** Over predictions, locking, unique/over, 10/3 scoring, leaderboard | ✅ Complete |
| **M5** Realtime fan chat, 5/10s rate limit (`429`), moderation (`422`) | ✅ Complete |
| **M6** Non-blocking 1-line AI commentary + grounded "Ask the match" | ✅ Complete |
| **M7** Responsive mobile-first UI, loading/empty/error states, a11y basics | ✅ Complete |
| **G2** AI innings summary (3 highlights when innings ends) | ✅ Complete |
| **G1** Multi-instance Redis pub/sub WS scaling | ⏳ Documented in `ARCHITECTURE.md` |
| **Bonus** Push notifications / offline PWA / voice Ask | ⏳ Planned next |

---

## AI Usage Log

| Stage | Tool | How It Was Used | Human Review / Verification |
|---|---|---|---|
| Architecture & Schema | Antigravity | Designed Prisma models, exact contract routes, and reconnect replay buffer | Verified DB constraints, `prisma db push`, and seeded test roles against Neon |
| Backend & Tests | Antigravity | Scaffolded Express + native `ws`, simulator, moderation, AI service, and Vitest suite | Verified `11/11` unit tests + live smoke tests (`403`, `409`, `422`, `429`, WS replay) |
| Frontend | Antigravity | Built React + Vite + Tailwind mobile-first UI components | Verified `tsc -b && vite build` clean with zero TypeScript errors |
| Docs | Antigravity | Drafted `README.md`, `ARCHITECTURE.md`, and contract verification script | Reviewed all endpoint names, trade-offs, and walkthrough talking points |
