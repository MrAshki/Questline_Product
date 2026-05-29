---
type: index
project: QuestLine
area: architecture
status: mapped
updated: 2026-05-28
---

# Architecture Index

## Purpose

Map the current QuestLine architecture for Obsidian navigation.

## Source References Inspected

- Project instructions and stack notes
- `CODEX_UX_SUMMARY.md`
- `CODEX_UI_SUMMARY.md`
- `QuestLine-MVP-UI_UX Page Specs.docx`
- `apps/api/src/app.module.ts`
- `apps/api/prisma/schema.prisma`
- Review files

## Stack

- [[pnpm Workspace]]
- [[Next.js App Router]]
- [[TypeScript]]
- [[TailwindCSS]]
- [[shadcn ui]]
- [[NestJS]]
- [[Prisma]]
- [[PostgreSQL]]
- [[PWA Readiness]]

## Application Layers

- [[Frontend App]]
  - Mobile-first Persian/RTL UI.
  - Shells: [[AuthShell]], [[CoachAppShell]], [[AthleteAppShell]], [[AdminShell]].
  - Shared UI components: Button, Input, Card, Badge, Tabs, Sheet, Modal, Toast, EmptyState, LockedState, LoadingSkeleton, ErrorState, StatusBadge, ConfirmationSheet, PageHeader.

- [[Backend API]]
  - NestJS modular API.
  - Modules mapped in [[Backend Modules Map]].
  - [[PaymentsModule]] documents the source-backed simple payment backend module surface.
  - Common response wrapper and exception filter exist in `apps/api/src/common`.

- [[Database]]
  - Prisma schema mapped in [[Prisma Data Model Map]].
  - PostgreSQL datasource through `DATABASE_URL`.

## Domain Boundaries

- [[Auth]] and [[Role Selection]] establish user identity and role.
- [[Coach Verification]] gates sensitive coach operations.
- [[Coach-athlete Relationship]] anchors private operations between coach and athlete.
- [[Quest System]] anchors public/private quest flows and quest sessions.
- [[Sessions]] and [[Attendance]] are operational records.
- [[Simple Payments]] stays separate from future economy features.
- [[Profiles]] and [[Follow System]] support discovery/social-adjacent surfaces without public feed behavior.
- [[Messaging]] remains MVP-scoped but implementation is Needs Review.
- [[Role Access Review]] tracks auth/role guards and release access-control review.

## UI Architecture Rules

- Persian-first, RTL-ready, mobile-first.
- Auth pages use [[AuthShell]] and avoid app navigation shells.
- Coach/Athlete app screens use role shells and bottom navigation on mobile.
- Locked actions must show short reasons.
- Operational pages prioritize status, next action, locked reasons, and current user tasks.
- Avoid neon/gaming/crypto/social-feed styling.

## Needs Review

- Actual frontend route source is `apps/web/app`; route inspection was later completed in [[Frontend Routes Map]].
- Frontend route architecture now uses the inspected `apps/web/app` route tree and `apps/web/components` shell/navigation context documented in [[Frontend Routes Map]].
- Messaging architecture and PWA implementation details remain incomplete in inspected source.
