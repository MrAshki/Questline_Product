---
type: business-rule
project: QuestLine
status: mapped
updated: 2026-05-28
---

# BR — Attendance Paid Only

## Purpose

Prevent unpaid or non-active quest participants from being treated as operational attendance participants.

## Rule Summary

Quest-session attendance eligibility is limited to active quest participants whose payment status is paid or waived and whose athlete account/profile links are present.

## Source Evidence

- `apps/api/src/coach-sessions/coach-sessions.service.ts` reads required quest participants using `status: ACTIVE`, `paymentStatus` in paid or waived states, and required athlete user/profile links.
- Quest-session attendance marking uses the same required-participant lookup before writing attendance.
- `apps/api/src/calendar/calendar.service.ts` counts coach-side quest-session participants using active paid or waived eligibility.
- `apps/api/src/payments/payments.service.ts` and `apps/api/src/athlete-quests/athlete-quests.service.ts` keep paid quest participants pending until payment succeeds.
- `apps/api/prisma/schema.prisma` separates quest participant status, payment status, and quest-session attendance records.

## Product Rule

For quest-session operations, unpaid or non-active participants must not be counted as required attendance participants and must not be marked as present, late, excused, or absent in the operational attendance flow.

Paid quest participants become attendance-eligible only after they are active and paid. Waived/free participants may be attendance-eligible when they are active and waived.

## Frontend Impact

Coach attendance views should only show eligible quest-session participants for operational marking. Athlete-facing session visibility may show non-active states, but those states must not be confused with operational attendance eligibility.

## Backend Impact

Quest-session attendance APIs must continue to use the required participant eligibility filter before writing or completing attendance. Calendar participant counts should remain aligned with attendance eligibility.

## Data Model Impact

Relevant data model fields include `QuestParticipant.status`, `QuestParticipant.paymentStatus`, `QuestParticipant.athleteUserId`, `QuestParticipant.athleteProfileId`, and `QuestSessionAttendance`.

## Related

- [[Attendance]]
- [[Athlete Payments]]
- [[Payment Activation]]
- [[Quest System]]
- [[BR-Payment-Activation]]

## Needs Review

- This rule is source-backed for quest-session attendance. Private training-session attendance is relationship/session-gated in the inspected backend and does not show the same direct payment gate.
- Confirm whether any future private-session payment rule should exist, or whether paid-only attendance remains scoped to quest-session operations.
