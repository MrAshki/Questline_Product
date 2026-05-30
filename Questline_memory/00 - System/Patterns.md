# Patterns

Durable workflow and implementation patterns for QuestLine.

## Planning pattern
Before implementation:
1. Read `CLAUDE.md`.
2. Read `Questline_memory/00 - System/Claude Memory Entry.md`.
3. Read only relevant memory nodes.
4. Produce a clear plan.
5. Wait for user approval.

## Review pattern
After implementation:
1. Run relevant validation commands.
2. Create a review file under `Review/`.
3. Do not commit until the user approves review.

## Scope pattern
MVP work must not accidentally introduce future modules such as wallet, marketplace, guild/anjoman, ML, native mobile, or public social feed.
