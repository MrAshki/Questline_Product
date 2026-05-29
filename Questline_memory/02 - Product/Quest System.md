---
type: concept
project: QuestLine
status: mapped
updated: 2026-05-29
---

# Quest System

## Purpose

Map the MVP coach quest system: public/private quests, draft-to-publish readiness, sessions, participants, payment activation, and the coach workspace.

## Current MVP Status

Quest system backend, data model, and core frontend routes are present. Current source evidence includes coach quest creation/detail/workspace routes, athlete quest list/detail routes, coach and athlete APIs, quest sessions, participants, and publish/payment rules.

## Source-Backed Summary

Quest visibility is explicit in the data model: `CoachQuest.visibility` is `PUBLIC` or `PRIVATE`. Private quests are one-athlete/invite oriented, while public quests are discoverable/registerable for athletes when visible and capacity rules allow.

Quest lifecycle is also explicit: `DRAFT`, `PUBLISHED`, `ACTIVE`, `COMPLETED`, `CLOSED`, and `CANCELLED`. The backend publish action requires an approved coach, approved discipline, a draft quest, required quest content, valid date range, public capacity where applicable, valid currency/price fields, and a complete session plan.

Draft/publish gate is source-backed. `CoachQuestsService.publish` calls `assertPublishable` and `assertSessionPlanComplete`. The coach quest workspace disables publish when `quest.isSessionPlanComplete` is false and tells the coach to create all planned sessions before publishing.

Quest sessions are first-class operational records. Coach quest sessions are created under `/coach/quests/:questId/sessions`, link to `QuestSession`, and create linked `CalendarEvent` records with `QUEST_SESSION` source type.

Participants are tracked with source, status, payment status, athlete identity links, and activation timestamps. Paid participant activation is payment-gated: coach activation cannot bypass payment for paid quest participants, and successful payment activation sets the participant to active/paid only after accepted terms and required identity/profile links exist.

The coach workspace is `/coach/quests/[id]`. It brings together lifecycle actions, participants, payment status, planned session progress, session creation, and links to quest-session attendance. Athlete quest surfaces exist at `/athlete/quests` and `/athlete/quests/[id]`.

## Related Code Areas

- `apps/web/app/coach/quests/page.tsx`
- `apps/web/app/coach/quests/new/page.tsx`
- `apps/web/app/coach/quests/[id]/page.tsx`
- `apps/web/app/coach/quests/[id]/sessions/[sessionId]/page.tsx`
- `apps/web/app/athlete/quests/page.tsx`
- `apps/web/app/athlete/quests/[id]/page.tsx`
- `apps/api/src/coach-quests/coach-quests.controller.ts`
- `apps/api/src/coach-quests/coach-quests.service.ts`
- `apps/api/src/athlete-quests/athlete-quests.controller.ts`
- `apps/api/src/athlete-quests/athlete-quests.service.ts`
- `apps/api/src/coach-sessions/coach-quest-sessions.controller.ts`
- `apps/api/src/coach-sessions/coach-sessions.service.ts`
- `apps/api/prisma/schema.prisma`

## Related Product Memory

- [[BR-Quest-Public-Private]]
- [[BR-Quest-Publish-Gate]]
- [[BR-Payment-Activation]]
- [[Calendar]]
- [[Attendance]]
- [[Payments]]
- [[Coach Dashboard]]
- [[Athlete Dashboard]]
- [[Frontend Routes Map]]
- [[Backend Modules Map]]
- [[Prisma Data Model Map]]

## Frontend Impact

Quest UI should preserve the distinction between public and private quests, show draft readiness before publish, keep planned session progress visible, and show participant/payment state without implying unpaid participants are active.

## Backend Impact

Backend remains the source of truth for quest publish readiness, visibility, participant mutation, capacity, terms acceptance, checkout, payment activation, session creation, calendar linkage, and attendance eligibility.

## Needs Review

- Confirm final athlete registration/checkout UX, because backend checkout URLs exist but frontend checkout routes are incomplete.
- Confirm final public quest discovery surface and navigation placement.
- Confirm exact private quest invite behavior when the athlete/contact does not yet have a full account.
