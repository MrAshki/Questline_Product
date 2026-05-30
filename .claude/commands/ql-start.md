---
description: "QuestLine session start. Restore continuity from the last session, then load relevant memory before planning."
---

Start a QuestLine session.

Steps:
1. Read `CLAUDE.md`.
2. Read `Questline_memory/00 - System/Claude Memory Entry.md`.
3. Read `Questline_memory/00 - System/North Star.md`.
4. **Restore continuity:** find the most recent file in `Questline_memory/04 - Daily Logs/` (ignore `_Template.md`). If one exists, read it and surface its `next:` / "گام بعدی" so we resume exactly where we stopped. If none exists, say so.
5. **Find relevant memory (token-efficient):**
   - **Preferred:** use the QMD CLI — run `qmd search "<topic>" -c questline-memory` (BM25, collection-scoped) for the likely next task. One search, stop, answer from returned snippets. Do **not** use `mcp__qmd__query` or `mcp__qmd__get` — they hang in the current Windows/Claude Code setup (MCP server is disabled).
   - **Fallback:** if the QMD CLI is unavailable, use `Questline_memory/00 - System/Memory Index.md` to navigate and read only the few nodes relevant to the task.
6. Do not edit files.
7. Summarize: repo purpose, workflow rules, where we left off last session, relevant memory, and the most likely next task.
8. Wait for user approval before doing anything.
