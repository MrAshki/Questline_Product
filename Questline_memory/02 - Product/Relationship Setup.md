---
type: concept
project: QuestLine
status: partial
updated: 2026-05-29
---

# Relationship Setup

## Purpose

Relationship Setup is the athlete onboarding step after accepting a coach invite and before the coach activates the relationship.

## Current MVP Status

Partial. The backend route and frontend setup form exist, but submitted setup data is returned with `persisted: false`, and coach activation remains a separate step.

## Source-Backed Summary

- Relationship setup routes are `GET /athlete/relationships/:id/setup` and `POST /athlete/relationships/:id/setup`.
- Setup is available only to athletes and only for owned `PENDING_SETUP` coach-athlete connections.
- Ownership is checked by athlete user id or phone.
- The setup form collects goal, experience level, limitations, and notes.
- Submitting setup ensures the athlete profile and backfills matching quest participants by phone.
- The service keeps connection status as `PENDING_SETUP` and returns setup data with `persisted: false`.
- The coach detail page can activate a pending-setup relationship separately, moving it to `ACTIVE`.

## Related Routes

- `/athlete/relationships/[id]/setup`
- `/athlete/invites`
- `/coach/athletes/[id]`
- `/coach/sessions/new`

## Related Code Areas

- `apps/api/src/athlete-relationship-setup/athlete-relationship-setup.controller.ts`
- `apps/api/src/athlete-relationship-setup/athlete-relationship-setup.service.ts`
- `apps/api/src/athlete-relationship-setup/dto/submit-athlete-relationship-setup.dto.ts`
- `apps/api/src/coach-athletes/coach-athletes.service.ts`
- `apps/api/prisma/schema.prisma`
- `apps/web/app/athlete/relationships/[id]/setup/page.tsx`
- `apps/web/app/coach/athletes/[id]/page.tsx`

## Related Product Memory

- [[Coach-athlete Relationship]]
- [[Athlete Invites]]
- [[Payments]]
- [[Sessions]]
- [[Coach Athletes]]

## Frontend Impact

The setup UI should keep the relationship visibly pending and avoid claiming activation or permanent setup persistence until that backend behavior is completed.

## Backend Impact

The backend enforces athlete ownership and pending-setup status, links athlete identity/profile, backfills quest participants, and currently returns non-persisted setup data.

## Needs Review

- Persisted setup fields and final activation policy need review.
- Confirm whether payment or session access should depend on completed setup data before coach activation.
