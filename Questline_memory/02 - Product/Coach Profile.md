---
type: concept
project: QuestLine
status: mapped
updated: 2026-05-29
---

# Coach Profile

## Purpose

Coach Profile is the coach trust and professional identity surface. It helps athletes and the coach understand public name, city, bio, avatar, verification/trust state, sport discipline context, and follow relationship state.

## Current MVP Status

Mapped for own coach profile, coach public profile from athlete context, profile settings/edit route, trust summary, follow request surfaces, and verification relationship.

## Source-Backed Summary

- Coaches have an own profile API and update API under `coaches/me/profile`.
- The own coach profile includes display name, avatar URL, profile visibility, public name, city, coach profile id, and bio.
- Coach profile route displays profile stats, trust/verification status, profile visibility, bio, and links to verification and quest areas.
- Athlete-facing coach profile route loads `coaches/:id/profile`, shows a public or private-preview view, and exposes follow and disabled messaging actions.
- The backend includes viewer follow status when an athlete views a coach profile.
- Coach verification and sport discipline approval are related trust inputs, but sensitive legal verification fields are not exposed as public profile fields.

## Related Routes

- `/coach/profile`
- `/coach/profile/settings`
- `/coach/profile/settings/edit`
- `/coach/verification`
- `/athlete/coaches/[id]`
- `/coach/follow-requests`

## Related Code Areas

- `apps/api/src/profiles/profiles.controller.ts`
- `apps/api/src/profiles/profiles.service.ts`
- `apps/api/src/follows/follows.service.ts`
- `apps/api/prisma/schema.prisma`
- `apps/web/app/coach/profile/page.tsx`
- `apps/web/app/coach/profile/settings/page.tsx`
- `apps/web/app/coach/profile/settings/edit/page.tsx`
- `apps/web/app/athlete/coaches/[id]/page.tsx`
- `apps/web/app/coach/follow-requests/page.tsx`

## Related Product Memory

- [[Coach Verification]]
- [[Sport Disciplines]]
- [[Coach Dashboard]]
- [[Follow System]]
- [[Avatar Navigation]]
- [[Profile Privacy]]

## Frontend Impact

Coach profile UI should present trust and professional identity without leaking verification-sensitive data. Athlete-facing coach profile pages should respect public/private preview behavior and avoid presenting messaging as active.

## Backend Impact

The backend checks coach ownership for own-profile updates, returns public/private profile responses, includes viewer follow state for athlete viewers, and validates avatar URL input.

## Needs Review

- Exact public trust badges and discipline display rules should stay aligned with coach verification and sport discipline approval pages.
- Messaging action remains disabled/Needs Review until [[Messaging Architecture]] is resolved.
