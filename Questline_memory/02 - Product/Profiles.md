---
type: concept
project: QuestLine
status: mapped
updated: 2026-05-29
---

# Profiles

## Purpose

Profiles are the user-facing identity surfaces for QuestLine. They connect role-specific profile pages, public/private visibility, previews, avatar navigation, and social-adjacent follow behavior.

## Current MVP Status

Mapped for coach profile, athlete profile, profile visibility, limited previews, profile avatar rendering, and follow-aware profile surfaces.

## Source-Backed Summary

- The backend `ProfilesModule` exposes profile visibility, user preview, coach own profile, athlete own profile, coach profile update, athlete profile update, coach public profile, and coach-facing athlete profile preview APIs.
- User profile visibility is modeled as `PUBLIC` or `PRIVATE`.
- Profile preview responses expose a visibility level: `OWNER`, `PUBLIC`, or `PRIVATE_PREVIEW`.
- Own coach and athlete profiles include editable display/profile fields and avatar URL.
- Public coach profile responses include follow status for athlete viewers.
- Coach-facing athlete profile preview can include an incoming follow request for coach review.
- Profile routes exist for coach profile, coach profile settings/edit, athlete profile, athlete settings, coach-facing athlete preview, and athlete-facing coach profile view.
- Profiles connect to [[Coach Profile]], [[Athlete Profile]], [[Profile Privacy]], [[Avatar Navigation]], and [[Follow System]].

## Related Routes

- `/coach/profile`
- `/coach/profile/settings`
- `/coach/profile/settings/edit`
- `/coach/athletes/profiles/[id]`
- `/athlete/profile`
- `/athlete/settings`
- `/athlete/coaches/[id]`

## Related Code Areas

- `apps/api/src/profiles/profiles.controller.ts`
- `apps/api/src/profiles/profiles.service.ts`
- `apps/api/prisma/schema.prisma`
- `apps/web/app/coach/profile/page.tsx`
- `apps/web/app/coach/profile/settings/page.tsx`
- `apps/web/app/coach/profile/settings/edit/page.tsx`
- `apps/web/app/coach/athletes/profiles/[id]/page.tsx`
- `apps/web/app/athlete/profile/page.tsx`
- `apps/web/app/athlete/settings/page.tsx`
- `apps/web/app/athlete/coaches/[id]/page.tsx`
- `apps/web/components/profile/ProfileAvatar.tsx`

## Related Product Memory

- [[Coach Profile]]
- [[Athlete Profile]]
- [[Profile Privacy]]
- [[Avatar Navigation]]
- [[Follow System]]
- [[Messaging Architecture]]

## Frontend Impact

Profile UI should keep role-specific profile surfaces distinct, show privacy state clearly, and use avatar/profile links where profile routes exist.

## Backend Impact

The backend owns visibility rules, profile preview response shape, own-profile updates, coach/athlete role checks, avatar URL validation, and profile data selection.

## Needs Review

- Full rollout of avatar-click navigation remains partial.
- Advanced privacy, report/block, and messaging-related profile visibility remain Needs Review.
