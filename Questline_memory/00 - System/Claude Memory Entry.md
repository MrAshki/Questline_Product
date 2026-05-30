# Claude Memory Entry

This repository uses `Questline_memory/` as the project memory vault.

Before planning or implementing any QuestLine task, Claude must:
1. Read `CLAUDE.md`.
2. Read `AGENTS.md` if referenced or available.
3. Read this file.
4. Check the relevant memory files in `Questline_memory/` only when needed.

Important memory locations:
- `Questline_memory/00 - System/Repo Map.md`
- `Questline_memory/00 - System/Agent Operating Manual.md`
- `Questline_memory/00 - System/Review and Commit Rules.md`
- `Questline_memory/00 - System/Session Digest.md` — auto-captured raw session log (git changes per session).
- `Questline_memory/01 - Repo Skills/`
- `Questline_memory/02 - Product/`
- `Questline_memory/03 - Decisions/`
- `Questline_memory/04 - Daily Logs/` — human-readable per-session logs (continuity between sessions).
- `Questline_memory/05 - Reviews/`

## Session continuity (Smart Memory)
- Every session is captured for continuity. There are two layers:
  1. **Session Digest** (`00 - System/Session Digest.md`) — raw git/file changes appended automatically by the `SessionEnd` hook.
  2. **Daily Logs** (`04 - Daily Logs/YYYY-MM-DD.md`) — clean human summary written by `/ql-wrap-up`, based on the template `_Template.md`.
- To resume work, `/ql-start` reads the most recent daily log so context is never lost between sessions.
- Durable items in a daily log (decisions, gotchas, patterns) should later be promoted to their canonical nodes (`09 - Decisions/`, `00 - System/Gotchas.md`, `00 - System/Patterns.md`).

Rules:
- Do not treat memory files as code.
- Do not rewrite product rules without explicit user approval.
- Do not commit review files.
- Use memory to plan, verify scope, and avoid repeating previous decisions.
