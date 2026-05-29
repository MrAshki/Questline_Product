---
type: concept
project: QuestLine
status: partial
updated: 2026-05-29
---

# Coach-athlete Relationship

## Purpose

Map the coach-athlete relationship as the operational anchor for athlete management, invites, setup, sessions, renewals, payments, and access.

## Current MVP Status

The relationship foundation is source-backed through schema, coach athlete APIs, athlete invite APIs, relationship setup APIs, and frontend routes. Some relationship setup and activation behavior remains Needs Review in current MVP maps, so this page is marked partial.

## Source-Backed Summary

The main data model is `CoachAthleteConnection`. It links coach profile, optional athlete user/profile, phone, sport discipline, relationship status, renewal status, access status, package/session information, and timestamps.

Coach-side relationship management is exposed through `/coach/athletes` and `/coach/athletes/[id]`, backed by `CoachAthletesModule`. Coach athlete operations require an approved coach profile. Coaches can list, create, view, update, and delete relationship records.

Creating a coach-athlete relationship uses a phone/contact and sport discipline. If the athlete user already exists, the invite is in-app and starts as `PENDING_ACCEPTANCE`; otherwise the backend returns a development SMS registration link and starts as `INVITED`.

Athletes view invites at `/athlete/invites`, backed by `AthleteInvitesModule`. Accepting an invite moves the relationship to `PENDING_SETUP` and links the athlete user/profile. Rejection moves it to `REJECTED`.

Relationship setup is available at `/athlete/relationships/[id]/setup` for `PENDING_SETUP` connections. Current service returns setup data but marks it `persisted: false`, so final persistence/product behavior needs review.

Operational access depends on relationship status and access state. Private coach sessions require an active relationship and active access. Renewal alerts are built from active relationships and expose access/renewal/session package states to coach dashboard surfaces.

## Related Code Areas

- `apps/web/app/coach/athletes/page.tsx`
- `apps/web/app/coach/athletes/[id]/page.tsx`
- `apps/web/app/athlete/invites/page.tsx`
- `apps/web/app/athlete/relationships/[id]/setup/page.tsx`
- `apps/api/src/coach-athletes/coach-athletes.controller.ts`
- `apps/api/src/coach-athletes/coach-athletes.service.ts`
- `apps/api/src/athlete-invites/athlete-invites.controller.ts`
- `apps/api/src/athlete-invites/athlete-invites.service.ts`
- `apps/api/src/athlete-relationship-setup/athlete-relationship-setup.controller.ts`
- `apps/api/src/athlete-relationship-setup/athlete-relationship-setup.service.ts`
- `apps/api/src/coach-renewal-alerts/coach-renewal-alerts.service.ts`
- `apps/api/prisma/schema.prisma`

## Related Product Memory

- [[Sessions]]
- [[Payments]]
- [[Athlete Dashboard]]
- [[Coach Dashboard]]
- [[Attendance]]
- [[Renewal Alerts]]
- [[Role Selection]]
- [[Coach Verification]]
- [[Prisma Data Model Map]]

## Frontend Impact

Frontend should treat the relationship as the stateful bridge between coach and athlete. Invite, setup, locked access, active access, renewal warnings, and ended states should be visible and not confused with full operational access.

## Backend Impact

Backend remains the source of truth for relationship ownership, invite state, athlete linking, setup eligibility, active access, renewal/access status, and session eligibility.

## Needs Review

- Relationship setup currently returns setup data with `persisted: false`; confirm final persistence and activation workflow.
- Confirm exact payment/renewal behavior for private coach-athlete relationships beyond source-backed renewal alerts and payment model links.
- Confirm whether coach activation from `PENDING_SETUP` needs additional athlete setup validation.
