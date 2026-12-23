# Krikbuzz Live — Architecture

## System Diagram
_To be added (Web Client ↔ REST API / WebSocket Hub ↔ PostgreSQL / Ball Simulator / LLM)._

## Data Model
- `users`: id, username, email, password_hash, points, created_at
- `matches`: id (`demo`), team_a, team_b, batting_team, runs, wickets, balls_bowled, overs, target, status, inning, updated_at
- `balls`: id, match_id, seq_number, inning, over_number, ball_in_over, runs_scored, is_wicket, event_type, commentary, batsman, bowler, created_at
- `predictions`: id, user_id, match_id, target_seq, prediction_type, predicted_value, status, points_awarded, created_at
- `chat_messages`: id, user_id, match_id, message, is_flagged, created_at

## Key Trade-offs
_Document decisions on reconnect catch-up (`seq_number`), async LLM calls vs. 3-second ball loop, and scaling._
