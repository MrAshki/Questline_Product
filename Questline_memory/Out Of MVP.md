---
type: concept
project: QuestLine
status: future
updated: 2026-05-29
---

# Out Of MVP

## Purpose

Keep a clear scope guardrail for concepts that must not be promoted into QuestLine MVP unless the project is explicitly re-scoped.

## Current MVP Status

This page is a future/out-of-MVP boundary. It is not a product implementation plan.

## Source-Backed Summary

Current QuestLine memory and project instructions keep the MVP focused on auth, role selection, coach verification, admin review, coach-athlete relationships, athlete management, sessions, attendance, simple payments, basic messaging, coach dashboard, athlete dashboard, and PWA-ready web app.

The following concepts are out of MVP:

- QP
- Wallet
- Cash-out
- Marketplace
- Guild / Anjoman
- [[Group Quest]]
- Guild Bank
- Event Vault
- ML
- Wearables
- Native Android
- Native iOS
- Public social feed

These concepts may appear in schema placeholders, old product documents, review notes, or future planning references. Their presence as links or enum values is not enough to make them MVP scope.

Future-looking enum placeholders such as `GUILD_QUEST` and `CLUB_EVENT` must stay treated as future/system placeholders unless explicitly re-scoped.

## Related Code Areas

- `Questline_memory/01 - Maps/MVP Status Map.md`
- `Questline_memory/09 - Decisions/Decision Index.md`
- `Questline_memory/03 - Business Rules/Business Rules Index.md`
- `apps/api/prisma/schema.prisma`

## Related Product Memory

- [[Quest System]]
- [[Payments]]
- [[Calendar]]
- [[Future Enum Placeholders]]

## Frontend Impact

Frontend MVP work should not create user-facing pages, navigation, or UI language for out-of-MVP concepts unless explicitly re-scoped.

## Backend Impact

Backend MVP work should not implement out-of-MVP business logic for these concepts. Future-looking enum values or placeholders should remain guarded as future scope.

## Needs Review

- Confirm whether future placeholder enum values such as `GUILD_QUEST` and `CLUB_EVENT` should remain in schema while explicitly excluded from MVP behavior.
- Confirm whether any future concept stubs should be created as `status: future` pages or remain centralized on this page only.
