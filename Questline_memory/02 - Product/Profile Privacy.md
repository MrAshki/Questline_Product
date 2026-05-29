---
type: concept
project: QuestLine
status: partial
updated: 2026-05-29
---

# Profile Privacy

## Purpose

Profile Privacy defines how QuestLine exposes public profile identity while protecting sensitive data and private profile details.

## Current MVP Status

Partial. Public/private visibility and limited previews are source-backed, but advanced privacy, report/block, and messaging-related privacy behavior remain Needs Review.

## Source-Backed Summary

- User profile visibility is modeled as `PUBLIC` or `PRIVATE`.
- Profile preview responses use `OWNER`, `PUBLIC`, or `PRIVATE_PREVIEW` visibility levels.
- Owner views can see own editable profile fields.
- Public views can expose safe profile fields such as display name, public name, avatar URL, city, and coach bio when allowed.
- Private previews intentionally limit profile data.
- Coach-facing athlete preview labels private profiles as limited preview.
- Athlete-facing coach profile displays follow state and limited bio behavior when the profile is private.
- Follow status is source-backed as a profile-adjacent state, but the current profile service does not use accepted follow as a general expanded-visibility rule.
- Messaging privacy and safety behavior are not fully implemented and should remain tied to [[Messaging Architecture]] Needs Review.

## Related Routes

- `/coach/profile`
- `/coach/athletes/profiles/[id]`
- `/athlete/profile`
- `/athlete/coaches/[id]`
- `/coach/follow-requests`

## Related Code Areas

- `apps/api/src/profiles/profiles.service.ts`
- `apps/api/src/profiles/dto/update-profile-visibility.dto.ts`
- `apps/api/src/follows/follows.service.ts`
- `apps/api/prisma/schema.prisma`
- `apps/web/app/coach/athletes/profiles/[id]/page.tsx`
- `apps/web/app/athlete/coaches/[id]/page.tsx`
- `apps/web/app/athlete/profile/page.tsx`
- `apps/web/app/coach/profile/page.tsx`

## Related Product Memory

- [[Profiles]]
- [[Follow System]]
- [[Messaging Architecture]]
- [[Avatar Navigation]]
- [[Out Of MVP]]

## Frontend Impact

Frontend profile surfaces should label private previews clearly, avoid exposing sensitive data, and keep follow/messaging actions separate from full profile access.

## Backend Impact

The backend shapes profile responses according to owner/public/private-preview visibility and keeps sensitive coach verification or athlete relationship data out of public profile responses.

## Needs Review

- Confirm whether accepted follows should ever expand private profile visibility.
- Confirm block/report/safety review behavior for profile views.
- Confirm messaging consent and privacy boundaries before enabling message entry points.
