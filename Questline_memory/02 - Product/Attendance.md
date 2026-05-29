---
type: concept
project: QuestLine
status: mapped
updated: 2026-05-29
---

# Attendance

## Purpose

Map QuestLine MVP attendance rules for private sessions and quest sessions, with special attention to paid/active quest participant gating.

## Current MVP Status

Attendance is present in backend modules, Prisma models, coach frontend routes, and quest-session detail flows. Quest-session attendance gating is source-backed. Private training-session attendance exists separately and does not show the same direct payment gate in inspected evidence.

## Source-Backed Summary

Attendance has two data paths:

- `AttendanceRecord` for private/training sessions.
- `QuestSessionAttendance` for quest sessions and quest participants.

Coach attendance routes include `/coach/attendance` and `/coach/quests/[id]/sessions/[sessionId]`. The quest-session detail UI allows a coach to start a quest session, mark attendance for each eligible participant, and complete the session only after attendance is complete.

Quest-session attendance eligibility is tied to active/paid participation. Backend required-participant lookups require `QuestParticipant.status: ACTIVE`, `paymentStatus` in `PAID` or `WAIVED`, and non-null athlete user/profile links before a participant can be counted or marked in quest-session attendance.

Attendance gating is aligned with sessions and calendar. Calendar summaries count active paid/waived quest participants, and quest-session completion checks attendance completeness against the same required participant set.

Coach verification also gates attendance operations in backend services. Approved coach verification is required for sensitive session and attendance operations.

## Related Code Areas

- `apps/web/app/coach/attendance/page.tsx`
- `apps/web/app/coach/quests/[id]/sessions/[sessionId]/page.tsx`
- `apps/api/src/attendance/attendance.controller.ts`
- `apps/api/src/attendance/attendance.service.ts`
- `apps/api/src/coach-sessions/coach-quest-sessions.controller.ts`
- `apps/api/src/coach-sessions/coach-sessions.service.ts`
- `apps/api/src/calendar/calendar.service.ts`
- `apps/api/prisma/schema.prisma`

## Related Product Memory

- [[BR-Attendance-Paid-Only]]
- [[BR-Payment-Activation]]
- [[Calendar]]
- [[Quest System]]
- [[Payments]]
- [[Prisma Data Model Map]]
- [[Backend Modules Map]]
- [[Frontend Routes Map]]

## Frontend Impact

Coach attendance screens should only present operational attendance for eligible participants and should clearly communicate locked or final states. Athlete-facing surfaces may display attendance status, but they must not expose coach-only marking tools.

## Backend Impact

Backend attendance and quest-session services must continue to enforce participant eligibility, approved-coach checks, session status rules, and completion checks before writing or finalizing attendance.

## Needs Review

- Confirm whether any future payment rule should apply to private training-session attendance, or whether paid-only gating remains quest-session specific.
- Confirm final athlete-facing attendance history surface beyond calendar and session detail visibility.
- Confirm all final Persian microcopy for attendance locked/final states.
