---
type: concept
project: QuestLine
status: mapped
updated: 2026-05-29
---

# Athlete Profile

## Purpose

Athlete Profile is the athlete identity surface for the athlete owner, coach previews, and relationship-aware operations.

## Current MVP Status

Mapped for athlete own profile, coach-facing athlete profile preview, profile visibility, avatar display, and follow request review context.

## Source-Backed Summary

- Athletes have an own profile API and update API under `athletes/me/profile`.
- Athlete own profile includes display name, avatar URL, profile visibility, public name, city, and athlete profile id.
- The athlete profile route displays owner profile state, overview/activity/privacy tabs, and links to athlete settings.
- Coach-facing athlete profile preview is available through `coach/athlete-profiles/:athleteProfileId/preview`.
- The coach-facing preview returns public or private-preview visibility and can include an incoming follow request.
- Athlete profile data connects to coach-athlete relationships, quest participation, sessions, attendance, payments, and follow requests in the data model.

## Related Routes

- `/athlete/profile`
- `/athlete/settings`
- `/coach/athletes/profiles/[id]`
- `/coach/follow-requests`
- `/athlete/invites`
- `/athlete/relationships/[id]/setup`

## Related Code Areas

- `apps/api/src/profiles/profiles.controller.ts`
- `apps/api/src/profiles/profiles.service.ts`
- `apps/api/src/follows/follows.service.ts`
- `apps/api/prisma/schema.prisma`
- `apps/web/app/athlete/profile/page.tsx`
- `apps/web/app/athlete/settings/page.tsx`
- `apps/web/app/coach/athletes/profiles/[id]/page.tsx`
- `apps/web/app/coach/follow-requests/page.tsx`

## Related Product Memory

- [[Coach-athlete Relationship]]
- [[Profile Privacy]]
- [[Athlete Dashboard]]
- [[Avatar Navigation]]
- [[Athlete Invites]]
- [[Relationship Setup]]

## Frontend Impact

Athlete profile UI should separate owner profile editing from coach-facing preview. Coach previews should show limited data when privacy requires it and should not expose sensitive athlete details.

## Backend Impact

The backend enforces athlete role for own-profile reads/updates, coach role for coach-facing athlete preview, and visibility-level response shaping.

## Needs Review

- Athlete profile stats and activity summaries appear partially placeholder-driven in the current UI.
- Relationship-specific athlete profile access should remain reviewed against privacy rules.
