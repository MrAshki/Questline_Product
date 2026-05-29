---
type: concept
project: QuestLine
status: mapped
updated: 2026-05-29
---

# Sessions

## Purpose

Map operational sessions in QuestLine MVP, including private coach sessions, athlete session visibility, quest sessions, calendar linkage, and attendance gating.

## Current MVP Status

Sessions are source-backed through coach session APIs, athlete session APIs, quest-session APIs, frontend routes, calendar integration, and attendance flows.

## Source-Backed Summary

Coach private sessions are exposed through `/coach/sessions`, `/coach/sessions/new`, and `/coach/sessions/[id]`, backed by `CoachSessionsController`. Coaches can list, create, view, and update session status.

Athlete sessions are exposed through `/athlete/sessions` and `/athlete/sessions/[id]`, backed by `AthleteSessionsController`. Athlete visibility is based on matching athlete user identity or relationship phone.

Private `TrainingSession` records link a coach, coach-athlete relationship, optional quest, athlete identity/profile, sport discipline, status, time range, and attendance records. Creating or managing coach sessions requires approved coach verification and relationship eligibility.

Quest sessions are exposed under `/coach/quests/[id]/sessions/[sessionId]` and backend routes under `coach/quests/:questId/sessions`. Quest sessions link to `QuestSession`, `CalendarEvent`, and `QuestSessionAttendance`.

Quest-session creation creates a calendar event with `sourceType: QUEST_SESSION` and participant access scope. Quest-session status changes update the linked calendar event status.

Attendance for quest sessions is gated to active quest participants whose payment status is `PAID` or `WAIVED` and who have athlete user/profile links. Quest sessions must be `IN_PROGRESS` to mark attendance, and completion requires attendance to be complete.

## Related Code Areas

- `apps/web/app/coach/sessions/page.tsx`
- `apps/web/app/coach/sessions/new/page.tsx`
- `apps/web/app/coach/sessions/[id]/page.tsx`
- `apps/web/app/athlete/sessions/page.tsx`
- `apps/web/app/athlete/sessions/[id]/page.tsx`
- `apps/web/app/coach/quests/[id]/sessions/[sessionId]/page.tsx`
- `apps/api/src/coach-sessions/coach-sessions.controller.ts`
- `apps/api/src/coach-sessions/coach-quest-sessions.controller.ts`
- `apps/api/src/coach-sessions/coach-sessions.service.ts`
- `apps/api/src/athlete-sessions/athlete-sessions.controller.ts`
- `apps/api/src/athlete-sessions/athlete-sessions.service.ts`
- `apps/api/prisma/schema.prisma`

## Related Product Memory

- [[Attendance]]
- [[Calendar]]
- [[Quest Sessions]]
- [[Quest System]]
- [[Coach-athlete Relationship]]
- [[Coach Verification]]
- [[BR-Attendance-Paid-Only]]

## Frontend Impact

Session UI should keep private sessions, athlete-visible sessions, and quest sessions distinct. Quest-session detail should expose attendance only when session status allows it and should clearly show final/locked states.

## Backend Impact

Backend session services must continue to enforce approved coach verification, active relationship/access rules, status transitions, calendar synchronization, quest participant payment eligibility, and attendance completion rules.

## Needs Review

- Confirm whether private training sessions should also create first-class `CalendarEvent` records, because current source evidence is strongest for quest-session calendar events.
- Confirm final cancellation/support flow for sessions.
- Confirm whether session feedback belongs in MVP or pilot/post-MVP tracking.
