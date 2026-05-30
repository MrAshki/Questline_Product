---
type: concept
project: QuestLine
status: mapped
updated: 2026-05-29
---

# Athlete Invites

## Purpose

Athlete Invites is the athlete-facing response flow for coach-to-athlete relationship invitations.

## Current MVP Status

Mapped for listing athlete invites, accepting/rejecting invitations, linking athlete identity/profile, and moving accepted invites into relationship setup.

## Source-Backed Summary

- Coaches create athlete invitations through the [[Coach Athletes]] flow.
- Athlete invite APIs are `GET /athlete/invites` and `POST /athlete/invites/:id/respond`.
- Athlete invite access is scoped by the athlete user's mobile phone or athlete user id.
- Athletes can respond only while the connection is `INVITED` or `PENDING_ACCEPTANCE`.
- Accepting an invite ensures an athlete profile, links athlete user/profile to the connection, sets status to `PENDING_SETUP`, and sets accepted time.
- Rejecting an invite sets status to `REJECTED` and ends the connection.
- Accepting an invite also updates matching quest participants by phone when the athlete profile was missing.
- The athlete invite page links accepted pending-setup relationships to `/athlete/relationships/[id]/setup`.

## Related Routes

- `/athlete/invites`
- `/athlete/relationships/[id]/setup`
- `/coach/athletes`

## Related Code Areas

- `apps/api/src/athlete-invites/athlete-invites.controller.ts`
- `apps/api/src/athlete-invites/athlete-invites.service.ts`
- `apps/api/src/coach-athletes/coach-athletes.service.ts`
- `apps/api/prisma/schema.prisma`
- `apps/web/app/athlete/invites/page.tsx`
- `apps/web/app/athlete/relationships/[id]/setup/page.tsx`
- `apps/web/app/coach/athletes/page.tsx`

## Related Product Memory

- [[Coach-athlete Relationship]]
- [[Relationship Setup]]
- [[Coach Athletes]]
- [[Athlete Dashboard]]
- [[Sessions]]

## Frontend Impact

Athlete invite UI should explain that accepting an invite does not immediately activate full coach operations; it moves the relationship to setup.

## Backend Impact

The backend owns invite visibility, athlete role checks, accept/reject transitions, athlete profile linking, and quest participant identity backfill.

## Needs Review

- Registration-link invite behavior for phone-only athletes is development-link based and should be reviewed before production messaging.
