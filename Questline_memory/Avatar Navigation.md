---
type: concept
project: QuestLine
area: ux
status: partial
updated: 2026-05-29
---

# Avatar Navigation

## Purpose

Avatar Navigation captures the UX rule that profile photos or avatars should act as profile entry points where a profile route exists and privacy allows it.

## Current MVP Status

Partial. Profile avatar rendering exists as a shared component, and profile routes exist for coach/athlete contexts, but a complete rollout across every card, participant row, calendar view, and future messaging surface is still listed as follow-up work.

## Source-Backed Summary

- `ProfileAvatar` renders avatar images, initials, and fallback icons.
- Frontend route maps connect profiles to coach profile, athlete profile, coach-facing athlete profile preview, and athlete-facing coach profile pages.
- Backend profile APIs include profile visibility and profile preview concepts.
- Current MVP status memory lists Avatar Navigation rollout across cards, participants, calendar, and later messages as remaining work.
- The behavior should respect profile visibility/privacy rules and should not imply public social feed behavior.

## Related Code Areas

- `apps/web/components/profile/ProfileAvatar.tsx`
- `apps/web/app/coach/profile/page.tsx`
- `apps/web/app/coach/athletes/profiles/[id]/page.tsx`
- `apps/web/app/athlete/profile/page.tsx`
- `apps/web/app/athlete/coaches/[id]/page.tsx`
- `apps/api/src/profiles/profiles.controller.ts`
- `apps/api/src/profiles/profiles.service.ts`

## Related Product Memory

- [[Profiles]]
- [[Profile Privacy]]
- [[Coach Profile]]
- [[Athlete Profile]]
- [[Follow System]]
- [[Out Of MVP]]

## Needs Review

- Confirm the complete list of places where avatars should be clickable.
- Confirm privacy behavior for private, hidden, or relationship-only profile previews.
- Confirm whether future messaging surfaces inherit this rule after messaging is implemented.
