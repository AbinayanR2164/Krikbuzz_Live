# Krikbuzz Live

Real-time, mobile-first cricket match centre with AI commentary, predictions, leaderboard, fan chat, and "Ask the match".

## Status
- Day 1 in progress: project setup, database schema, auth/matches API, and `demo` ball simulator.

## Setup
1. Copy `server/.env.example` to `server/.env` and fill in your values.
2. Backend setup (coming in Step 3).
3. Frontend setup (coming on Day 2).

## Environment Variables
See `server/.env.example`.

## Test Logins
_To be added after Auth API is complete._

## Feature Status
- [ ] Auth API (`register`, `login`, `me`)
- [ ] Matches API (`list`, `detail`, `balls?afterSeq=`)
- [ ] Always-live `demo` ball simulator (≤3s interval, forever loop)
- [ ] WebSocket hub + reconnect catch-up
- [ ] Mobile-first scoreboard & ball-by-ball feed
- [ ] Predictions & leaderboard
- [ ] Fan chat + moderation
- [ ] AI commentary & "Ask the match"

## AI Usage Log
_Document AI tools used and key architectural reviews here._
