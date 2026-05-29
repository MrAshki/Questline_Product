---
type: concept
project: QuestLine
status: mapped
updated: 2026-05-29
---

# Follow System

## Purpose

Follow System is QuestLine's social-adjacent profile relationship feature. It supports profile following and request review without becoming a public social feed.

## Current MVP Status

Mapped for athlete-to-coach follow request, public-profile auto-accept, private-profile pending review, coach accept/reject, delete/cancel, follower/following lists, and follow summary.

## Source-Backed Summary

- Follow APIs support request, accept, reject, delete, list following, list followers, and follow summary.
- Only athletes can request to follow a coach.
- Athletes cannot follow themselves.
- The target user must be an active coach with an active coach profile.
- Public coach profiles produce accepted follows; private coach profiles produce pending follows.
- Coaches can accept or reject pending follows targeted at them.
- Athletes can delete/cancel non-blocked follows.
- Follow status values include pending, accepted, rejected, blocked, and cancelled.
- Follow data connects athlete profile, coach profile, public profile previews, and future messaging consent boundaries.
- Current memory decisions say follow must not automatically imply chat permission.

## Related Routes

- `/coach/follow-requests`
- `/athlete/coaches/[id]`
- `/coach/athletes/profiles/[id]`

## Related Code Areas

- `apps/api/src/follows/follows.controller.ts`
- `apps/api/src/follows/follows.service.ts`
- `apps/api/src/profiles/profiles.service.ts`
- `apps/api/prisma/schema.prisma`
- `apps/web/app/coach/follow-requests/page.tsx`
- `apps/web/app/athlete/coaches/[id]/page.tsx`
- `apps/web/app/coach/athletes/profiles/[id]/page.tsx`

## Related Product Memory

- [[Profiles]]
- [[Profile Privacy]]
- [[Messaging Architecture]]
- [[Avatar Navigation]]
- [[Coach Profile]]
- [[Athlete Profile]]

## Frontend Impact

Follow UI should stay profile-adjacent: follow request buttons, pending/accepted states, and coach review surfaces. It should not add public feed behavior or imply active messaging.

## Backend Impact

The backend enforces athlete-to-coach follow direction, status transitions, duplicate follow handling, profile visibility-based auto-accept/pending behavior, and follow summaries.

## Needs Review

- Confirm how blocked follows are created/managed because current controller exposes delete but not a full moderation UI.
- Confirm whether accepted follows affect any future messaging consent rule.
