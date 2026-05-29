---
type: concept
project: QuestLine
status: mapped
updated: 2026-05-29
---

# Athlete Dashboard

## Purpose

Map the MVP athlete dashboard as the athlete-facing home for relationship status, quests, calendar, payments, profile access, and future messaging gaps.

## Current MVP Status

The athlete dashboard route exists at `/athlete/dashboard`, and athlete navigation includes dashboard, calendar, quests, and settings/profile areas. The current dashboard is partly static/placeholder-driven and does not yet provide complete payment or messaging surfaces.

## Source-Backed Summary

Athlete dashboard is protected by athlete role and uses `AthleteAppShell`. It links to `/athlete/calendar`, `/athlete/quests`, `/athlete/invites`, and `/athlete/profile`.

Athlete quest routes exist at `/athlete/quests` and `/athlete/quests/[id]`. They show quest status, participant status, payment status, visibility, coach identity, and quest detail. The detail page currently displays a registration/payment placeholder instead of a complete checkout flow.

Athlete calendar exists at `/athlete/calendar`. It loads the athlete calendar API and displays quest-session schedule items plus participant, payment, and attendance status where available.

Athlete profile and settings routes exist. The athlete bottom navigation treats `/athlete/settings` and `/athlete/profile` as the settings/profile area.

Payment and messaging are incomplete on the frontend. The route map shows no `/athlete/payments` route and no `/athlete/messages` route. The athlete dashboard contains payment and message cards/placeholders, and settings mention payment notifications, but full MVP payment/message UI is still missing.

## Related Code Areas

- `apps/web/app/athlete/dashboard/page.tsx`
- `apps/web/app/athlete/calendar/page.tsx`
- `apps/web/app/athlete/quests/page.tsx`
- `apps/web/app/athlete/quests/[id]/page.tsx`
- `apps/web/app/athlete/invites/page.tsx`
- `apps/web/app/athlete/profile/page.tsx`
- `apps/web/app/athlete/settings/page.tsx`
- `apps/web/components/shells/navigation/AthleteBottomNav.tsx`
- `apps/api/src/athlete-quests/athlete-quests.controller.ts`
- `apps/api/src/calendar/athlete-calendar.controller.ts`
- `apps/api/src/payments/payments.controller.ts`

## Related Product Memory

- [[Frontend Routes Map]]
- [[MVP Status Map]]
- [[Quest System]]
- [[Calendar]]
- [[Payments]]
- [[Payment Frontend Route Plan]]
- [[ADR-Frontend-Missing-Routes]]
- [[Attendance]]
- [[Profiles]]

## Frontend Impact

Athlete dashboard should remain the quick status surface for active relationship, next sessions, quest/payment state, invites, profile, and missing/locked features. Payment and messaging entries should not imply full functionality until routes/surfaces exist.

## Backend Impact

Athlete dashboard depends on athlete quest, calendar, invite, profile, and future payment/message APIs. Current source-backed backend payment APIs exist, but the athlete payment UI is not complete.

## Needs Review

- Confirm final `/athlete/payments` route and dashboard entry behavior.
- Confirm final athlete checkout/status/result UX.
- Confirm messaging backend, consent model, and `/athlete/messages` route plan.
- Confirm whether the athlete dashboard should load live relationship/session summaries instead of static placeholder summary cards.
