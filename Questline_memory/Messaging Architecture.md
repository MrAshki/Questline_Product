---
type: concept
project: QuestLine
status: needs-review
updated: 2026-05-29
---

# Messaging Architecture

## Purpose

Map the current messaging state without claiming messaging is fully implemented.

## Current MVP Status

Messaging is MVP-scoped in current memory maps and taskline references, but current route/schema/module evidence shows messaging backend and dedicated coach/athlete message UI are incomplete or unresolved.

## Source-Backed Summary

Current frontend route inspection does not show `/coach/messages` or `/athlete/messages`. Coach and athlete dashboard/settings/profile surfaces include message placeholders or "later" states, but not a complete messaging workflow.

Current backend module inspection does not show a messaging module, and the Prisma data model map notes that messaging models are not present in the inspected schema.

The existing `Follow System` and profile pages are social-adjacent. Current decisions say follow should not automatically imply chat permission. Messaging should remain consent-based if implemented, but the consent model and route/API design are not yet source-backed.

Because messaging is incomplete, it should stay visible as an MVP gap and should not be confused with public social feed, public chat, marketplace messaging, or future social features.

## Related Code Areas

- `apps/web/app/coach/profile/settings/page.tsx`
- `apps/web/app/coach/athletes/profiles/[id]/page.tsx`
- `apps/web/app/athlete/coaches/[id]/page.tsx`
- `apps/api/src/follows/follows.controller.ts`
- `apps/api/src/follows/follows.service.ts`
- `apps/api/src/profiles/profiles.controller.ts`
- `apps/api/prisma/schema.prisma`

## Related Product Memory

- [[ADR-Frontend-Missing-Routes]]
- [[Follow System]]
- [[Profiles]]
- [[Frontend Routes Map]]
- [[Backend Modules Map]]
- [[MVP Status Map]]
- [[Out Of MVP]]

## Frontend Impact

Frontend should keep messaging entries as unavailable, placeholder, or Needs Review until actual MVP message routes and UX are implemented. Existing placeholders should not route to missing pages.

## Backend Impact

Backend messaging APIs, data model, consent boundaries, report/block behavior, and ownership rules need design and implementation before messaging can be marked mapped.

## Needs Review

- Confirm messaging data model and APIs.
- Confirm coach and athlete message route plan.
- Confirm consent model and whether follows, relationships, or both affect message eligibility.
- Confirm report/block/safety behavior for MVP.
