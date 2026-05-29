---
type: concept
project: QuestLine
status: mapped
updated: 2026-05-29
---

# Coach Athletes

## Purpose

Coach Athletes is the coach-side management surface for inviting athletes, reviewing relationship status, activating pending setup, and accessing relationship operations.

## Current MVP Status

Mapped for approved-coach athlete invitation, list/detail management, relationship status updates, delete, session links, renewal/access summaries, and locked states.

## Source-Backed Summary

- Coach athlete APIs expose list, create, detail, update, and delete under `/coach/athletes`.
- Coach athlete operations require an authenticated coach with approved verification.
- Creating a connection requires local display name, phone, and an approved sport discipline.
- Duplicate active/pending invitations are blocked for the same coach, phone, and sport discipline.
- Existing users receive in-app invite state; phone-only users receive a development registration link.
- Coach athletes page filters by status and displays invite/relationship state.
- Coach athlete detail shows relationship overview, session links, attendance guide, renewal/access state, relationship settings, and future placeholders for payments/messages/training plan.
- Coaches can activate only `PENDING_SETUP` connections.
- Active relationships unlock session creation and private quest creation entry points.

## Related Routes

- `/coach/athletes`
- `/coach/athletes/[id]`
- `/coach/athletes/profiles/[id]`
- `/coach/sessions/new`
- `/coach/quests/new`
- `/athlete/invites`
- `/athlete/relationships/[id]/setup`

## Related Code Areas

- `apps/api/src/coach-athletes/coach-athletes.controller.ts`
- `apps/api/src/coach-athletes/coach-athletes.service.ts`
- `apps/api/src/athlete-invites/athlete-invites.service.ts`
- `apps/api/src/athlete-relationship-setup/athlete-relationship-setup.service.ts`
- `apps/api/src/coach-renewal-alerts/coach-renewal-alerts.service.ts`
- `apps/api/prisma/schema.prisma`
- `apps/web/app/coach/athletes/page.tsx`
- `apps/web/app/coach/athletes/[id]/page.tsx`

## Related Product Memory

- [[Coach-athlete Relationship]]
- [[Athlete Invites]]
- [[Relationship Setup]]
- [[Coach Dashboard]]
- [[Sessions]]
- [[Coach Verification]]

## Frontend Impact

Coach athlete UI should keep pending, setup, active, paused, ended, rejected, and cancelled states clear so coaches do not assume operational access before activation.

## Backend Impact

The backend enforces approved coach verification, discipline approval, duplicate prevention, invite delivery mode, relationship state transitions, and ownership-scoped access.

## Needs Review

- Production invite delivery should replace the development SMS-link behavior.
- Payment/message/training-plan panels are placeholders and should not be treated as completed.
