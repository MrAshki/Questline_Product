---
type: concept
project: QuestLine
area: ux
status: partial
updated: 2026-05-29
---

# Avatar Navigation

## Purpose

Avatar Navigation captures the UX rule that wherever a profile photo/avatar appears, clicking it should open that person's profile page when a route and privacy-safe preview exist.

## Current MVP Status

Partial. Avatar rendering and some avatar links exist, but rollout across every card, participant row, calendar view, and future messaging surface remains incomplete.

## Source-Backed Summary

- `ProfileAvatar` renders avatar images, initials, and fallback icons.
- Coach profile, athlete profile, coach-facing athlete preview, athlete-facing coach profile, and follow request routes all use profile/avatar concepts.
- Coach follow request cards link the athlete avatar/name to `/coach/athletes/profiles/[id]` when an athlete profile id exists.
- Profile routes support limited preview behavior for private profiles.
- Wherever profile photos/avatars appear, the intended rule is: clicking opens the person's profile page when the app has enough identity and privacy-safe route context.
- If a profile is private, the UI should show a limited preview and a follow/request action where source-backed.
- Sensitive data such as legal identity, payment details, contact details, and verification documents must never be exposed through avatar navigation.
- Avatar navigation must not create public social feed behavior.

## Related Routes

- `/coach/profile`
- `/coach/athletes/profiles/[id]`
- `/athlete/profile`
- `/athlete/coaches/[id]`
- `/coach/follow-requests`

## Related Code Areas

- `apps/web/components/profile/ProfileAvatar.tsx`
- `apps/web/app/coach/profile/page.tsx`
- `apps/web/app/coach/athletes/profiles/[id]/page.tsx`
- `apps/web/app/athlete/profile/page.tsx`
- `apps/web/app/athlete/coaches/[id]/page.tsx`
- `apps/web/app/coach/follow-requests/page.tsx`
- `apps/api/src/profiles/profiles.controller.ts`
- `apps/api/src/profiles/profiles.service.ts`

## Related Product Memory

- [[Profiles]]
- [[Profile Privacy]]
- [[Coach Profile]]
- [[Athlete Profile]]
- [[Follow System]]

## Frontend Impact

Frontend components should wrap avatars in profile links only when the destination route exists and the viewer is allowed to see a safe profile or preview.

## Backend Impact

Backend profile preview APIs must continue to enforce visibility levels and exclude sensitive data so avatar navigation cannot bypass privacy boundaries.

## Needs Review

- Confirm all UI locations where avatars should be clickable.
- Confirm privacy behavior for relationship-only athlete previews.
- Confirm whether future messaging surfaces inherit avatar navigation after messaging is implemented.
