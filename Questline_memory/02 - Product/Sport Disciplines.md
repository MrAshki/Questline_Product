---
type: concept
project: QuestLine
status: mapped
updated: 2026-05-29
---

# Sport Disciplines

## Purpose

Sport Disciplines are the QuestLine catalog used to classify coach verification, coach-athlete relationships, quests, sessions, payments context, and athlete-facing surfaces.

## Current MVP Status

Mapped. The active discipline catalog is source-backed, and approved coach discipline checks are used by sensitive coach operations.

## Source-Backed Summary

- The backend exposes active, non-deleted sport disciplines through `GET /sport-disciplines`.
- The discipline response includes id, code, Persian name, and optional English name.
- Coach verification requires selected sport disciplines.
- Coach verification documents may be tied to a selected sport discipline.
- Admin review can approve, reject, request more information, or suspend discipline approvals.
- The Prisma model connects sport disciplines to coach approvals, coach verification documents, coach-athlete connections, coach quests, quest sessions, and training sessions.
- Coach athlete creation, quest creation/update/publish paths, and session operations check that the coach is approved for the relevant discipline before sensitive operations proceed.

## Related Routes

- `GET /sport-disciplines`
- `/coach/verification`
- `/admin/coach-verifications`
- `/coach/athletes`
- `/coach/quests/new`

## Related Code Areas

- `apps/api/src/sport-disciplines/sport-disciplines.controller.ts`
- `apps/api/src/sport-disciplines/sport-disciplines.service.ts`
- `apps/api/src/coach-verification/coach-verification.service.ts`
- `apps/api/src/admin-coach-verifications/admin-coach-verifications.service.ts`
- `apps/api/src/coach-athletes/coach-athletes.service.ts`
- `apps/api/src/coach-quests/coach-quests.service.ts`
- `apps/api/src/coach-sessions/coach-sessions.service.ts`
- `apps/api/prisma/schema.prisma`

## Related Product Memory

- [[Coach Verification]]
- [[Coach Verification Documents]]
- [[Admin Review]]
- [[Quest System]]
- [[Sessions]]
- [[Coach Profile]]

## Frontend Impact

Frontend forms that ask coaches to create verification submissions, athletes, quests, or sessions should use the active discipline catalog and avoid presenting out-of-scope catalog behavior as social or marketplace functionality.

## Backend Impact

Backend services use sport disciplines as both classification data and approval gates. The discipline catalog must stay consistent with coach approval checks so coaches cannot operate in unapproved disciplines.

## Needs Review

- Confirm discipline seed/administration ownership before release.
- Confirm whether inactive discipline handling needs an admin UI.
- Confirm copy and localization for discipline names.
