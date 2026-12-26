# Krikbuzz Live — Architecture

## System Diagram

```mermaid
flowchart LR
    Client["Web Client (React + Vite + Tailwind)\nVercel · Mobile-first"]
    API["Node.js + Express REST API\nRender · Bearer JWT + Zod"]
    WS["Native WebSocket Hub (/ws)\nws · Room fan-out + replay buffer"]
    Sim["Ball Simulator (demo)\n2.5s loop · Atomic TX"]
    DB[("Neon PostgreSQL\nPrisma ORM")]
    AI["LLM Service (Gemini / Groq)\nAsync commentary · Q&A · Moderation"]
    Redis["Redis Pub/Sub (Planned G1)\nMulti-instance fan-out"]

    Client -->|"REST /api/*"| API
    Client <-->|"WS /ws?matchId&since"| WS
    API --> DB
    Sim -->|"Prisma $transaction"| DB
    Sim -->|"matchEvents emit"| WS
    Sim -.->|"non-blocking async"| AI
    API --> AI
    WS --> DB
    WS -.->|"future horizontal scale"| Redis
```

---

## Data Model (Neon PostgreSQL + Prisma)

| Table | Purpose | Key Constraints / Indexes |
|---|---|---|
| `User` | Accounts & server-enforced roles (`fan` / `admin`) | `@unique(email)` |
| `Match` | Live scoreboard state (`demo` always-live T5) | PK `id` (`"demo"`), tracks `lastSeq`, `innings`, `legalBalls`, `target` |
| `Ball` | Immutable ball-by-ball log | `@@unique([matchId, seq])`, `@@index([matchId, seq])`, `@@index([matchId, innings, over])` |
| `Prediction` | Fan over predictions (`0-5`, `6-10`, `11+`) | `@@unique([userId, matchId, innings, over])` (prevents double predictions) |
| `ChatMessage` | Fan chat & moderation audit trail | `@@index([matchId, createdAt])`, `isFlagged` boolean |
| `InningsSummary` | G2 AI innings highlights (3 bullets) | `@@index([matchId, innings])` |

---

## Key Walkthrough Topics

### 1. How a Reconnecting Fan Gets Missed Balls (Zero Gaps, Zero Duplicates)
- Every delivery gets a **monotonically increasing integer `seq`** inside a Prisma transaction (`match.lastSeq + 1`), guaranteed unique per match by `@@unique([matchId, seq])`.
- When a client loses network and reconnects to `/ws?matchId=demo&since=<lastSeq>`:
  1. The server adds the socket to the match room with `ws._replaying = true` and **buffers** any live balls that arrive during replay.
  2. It queries Postgres for all missed balls (`seq > since`, ordered `seq ASC`) and streams them **in order**.
  3. It sorts and flushes the replay buffer for any `seq > ws._lastSentSeq` (deduplicating overlap), then sets `ws._replaying = false` for direct live fan-out.
- On the client (`useMatchSocket.ts`), balls are stored in a `Map<number, BallMessage>` keyed by `seq`, guaranteeing **strict order and zero duplicates** even under rapid reconnects.

### 2. How We Stop the AI From Inventing Stats
- **Pre-LLM Guardrail:** Out-of-scope questions (weather, venue, prior-match history, toss, salary, future predictions) are refused before calling any LLM.
- **Authoritative Aggregation:** `computeMatchStats()` calculates batter runs/SR, bowler wickets/economy, boundaries, and extras from stored `Ball` rows, with questions scoped to a named innings when possible.
- **Intent Classification, Data Answers:** Gemini/Groq maps unfamiliar wording to a small allowed scorecard intent. The server renders the response using the corresponding database facts; the model never supplies player names or numbers. If classification is unavailable or unsupported, the server returns its grounded fallback/refusal.
- **Validated Commentary:** Balls emit immediately with template commentary. A non-blocking model upgrade is accepted only when it stays within 18 words, names the recorded batter and bowler, and uses numbers present in that delivery's data.
- **Factual Summaries:** The model chooses three highlight categories; the server renders each highlight from computed innings stats. Summary totals are taken from the completed innings' last ball, not the reset live scoreboard.

### 3. What Breaks First at 100,000 Fans (and How to Scale)
1. **Single Node.js Process WS Fan-Out & Memory:** Holding 100k concurrent TCP/WebSocket connections in one container hits file descriptor limits, memory pressure, and event-loop broadcast latency.
   - *Fix:* Run multiple stateless WS pods behind a load balancer (ALB / Nginx) connected via **Redis Pub/Sub (G1)** so each pod only broadcasts to its own local sockets.
2. **Database Write & Replay Contention:** If 100k fans reconnect simultaneously after a network blip (thundering herd), 100k `SELECT * FROM Ball WHERE seq > X` queries hammer Postgres.
   - *Fix:* Cache the latest 500 balls in a **Redis ring buffer / sorted set**, add jittered exponential backoff on client reconnects (already implemented), and route DB reads through PgBouncer + read replicas.
3. **In-Memory Chat Rate Limiter:** Our current sliding-window limiter is per-process.
   - *Fix:* Move rate-limit counters to **Redis** (`INCR` + `EXPIRE` or Lua sliding window) so the 5 msgs / 10s limit is global across all instances.
4. **LLM API Rate Limits:** Calling an LLM for every delivery, moderation request, summary, or unusual fan question can throttle quickly.
   - *Fix:* Commentary is generated once per delivery (never per fan); question classification and summary highlight selection use compact prompts. Deterministic answers remain available when those calls fail. Configured chat moderation returns `503` rather than accepting an unmoderated message when its provider is unavailable.

---

## Key Trade-Offs

| Decision | Benefit | Trade-Off |
|---|---|---|
| **Native `ws` instead of Socket.IO** | Matches required `/ws?matchId&since` JSON contract directly; lower overhead | Built reconnect backoff & room management ourselves |
| **PostgreSQL (Neon) + Prisma** | Strong unique constraints & atomic `$transaction` for `seq` and predictions | Slightly higher latency per ball write vs pure in-memory |
| **5-over T5 `demo` match** | Overs finish rapidly so predictions score and innings flip quickly during demos | Shorter innings than T20 (configurable via `oversLimit`) |
| **Async AI commentary + fallback** | Never delays <1s delivery fan-out or crashes on LLM limits | Clients may see template line briefly before AI upgrade patches in |
| **Pre-filter + optional LLM moderation** | Instant blocking & works without external LLM keys | Subtle sarcasm may rely on the optional LLM pass |
