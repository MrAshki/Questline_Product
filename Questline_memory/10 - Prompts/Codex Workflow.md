---
type: prompt
area: codex
status: active
updated: 2026-05-28
---

# Codex Workflow

## Core Rule

Codex must first produce an implementation plan and wait for approval.

## QuestLine Workflow

1. Inspect the current task.
2. Produce a clear implementation plan.
3. Wait for user approval.
4. Implement only the approved scope.
5. Run validation.
6. Summarize changed files.
7. User reviews manually.
8. Fix issues.
9. Commit and push only after approval.

## Validation Commands

pnpm lint

pnpm typecheck

pnpm build

## Obsidian Rule

When working on Obsidian documentation, Codex must only create or update Markdown files inside:

C:\Users\ashkriz\Desktop\QL\Questline-obsidian

It must not modify:

C:\Users\ashkriz\Desktop\QL\Questline_Product
