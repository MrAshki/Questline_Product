---
type: concept
project: QuestLine
area: relationship
status: partial
updated: 2026-05-29
---

# Coach Follow Requests

## Purpose

Coach Follow Requests is the coach-facing review surface for pending athlete follow requests. It belongs to the profile/follow relationship layer and must stay social-adjacent, not a public social feed.

## Current MVP Status

Partial. The coach-facing pending follow request route and accept/reject behavior are source-backed, but broader follow safety, block/report behavior, and messaging implications remain Needs Review.

## Source-Backed Summary

- Frontend route `/coach/follow-requests` exists.
- The page is wrapped in `CoachAppShell` and gated with `RequireRole` for `COACH`.
- The page lists pending follower requests by calling the follower list with `PENDING` status.
- Coaches can accept or reject each pending follow request.
- Accepted/rejected requests are removed from the pending list after a successful action.
- Athlete avatar/name links to `/coach/athletes/profiles/[id]` when an athlete profile id is present.
- Backend follow APIs include request, accept, reject, delete, following list, followers list, and follow summary.
- Backend accept/reject requires the coach to be the target user and only permits pending follows.
- Follow behavior must not be treated as public feed or automatic chat permission.

## Related Routes

- `/coach/follow-requests`
- `/coach/athletes/profiles/[id]`
- `/athlete/coaches/[id]`

## Related Code Areas

- `apps/web/app/coach/follow-requests/page.tsx`
- `apps/api/src/follows/follows.controller.ts`
- `apps/api/src/follows/follows.service.ts`
- `apps/web/components/profile/ProfileAvatar.tsx`
- `apps/web/components/auth/index.tsx`

## Related Product Memory

- [[Follow System]]
- [[Profiles]]
- [[Profile Privacy]]
- [[Coach Profile]]
- [[Athlete Profile]]
- [[Messaging Architecture]]
- [[Avatar Navigation]]

## Frontend Impact

The coach follow-request page should remain focused on pending request review, safe profile preview navigation, and clear accept/reject outcomes. It should not expose public-feed behavior or enabled messaging.

## Backend Impact

The backend owns follow ownership checks, pending-only accept/reject transitions, and follower/following query status behavior.

## Needs Review

- Confirm block/report/moderation behavior for follow requests.
- Confirm whether accepted follows affect future messaging consent.
- Confirm empty/error/loading copy after Persian text cleanup.
