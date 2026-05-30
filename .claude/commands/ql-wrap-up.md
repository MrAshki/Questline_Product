---
description: "QuestLine wrap-up. Review session, then write a daily log for continuity into 04 - Daily Logs/."
---

Wrap up the QuestLine session.

## 1. Review the session
Check:
1. What files changed? (use `git status` / `git diff --stat` and the latest entry in `Questline_memory/00 - System/Session Digest.md`)
2. Was a review file created under `Review/`?
3. Were `pnpm lint`, `pnpm typecheck`, or build needed/run?
4. Were Prisma commands needed/run?
5. Did any durable decision/pattern/gotcha appear?
6. Are review files unstaged?
7. Is commit allowed, or should we wait?

## 2. Write the daily log (continuity)
- Target file: `Questline_memory/04 - Daily Logs/YYYY-MM-DD.md` (today's date).
- If today's log already exists, append a new session section instead of overwriting.
- Base it on `Questline_memory/04 - Daily Logs/_Template.md`.
- Fill: goal, completed, files-changed (from Session Digest), decisions, gotcha, validation, and a precise "next" step.
- Preserve Persian UTF-8. This is memory, not a review file — it is allowed to be committed later if the user wants.

## 3. Report
- Done
- Validated
- Needs review
- Daily log written (path)
- Memory promotions suggested (decisions/gotchas/patterns to move to canonical nodes)
- Next recommended task

Do not commit unless explicitly requested.
