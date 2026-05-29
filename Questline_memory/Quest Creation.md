---
type: route
project: QuestLine
area: product
status: mapped
updated: 2026-05-29
---

# Quest Creation

## Purpose

Quest Creation is the coach-side product flow for creating a quest draft before publishing it into athlete-visible quest surfaces.

## Source-Backed Summary

- Frontend route: `/coach/quests/new`.
- Backend route: `POST /coach/quests`.
- Coach quest creation requires an authenticated coach with approved coach verification.
- The backend creates quests in `DRAFT` status.
- Quest visibility can be public or private. Private quests require an athlete phone and default to capacity 1.
- Quest creation stores discipline, title, summary/description, location, start/end dates, capacity, planned session count, price, and currency.
- Publishing is a separate action from creation. Publish checks draft status, approved discipline, publishable content, and complete planned session setup.
- Quest creation connects to sessions, calendar visibility, and payment activation through the broader quest lifecycle.

## Related Code Areas

- `apps/web/app/coach/quests/new/page.tsx`
- `apps/api/src/coach-quests/coach-quests.controller.ts`
- `apps/api/src/coach-quests/coach-quests.service.ts`
- `apps/api/src/coach-quests/dto/create-coach-quest.dto.ts`

## Related Product Memory

- [[Quest System]]
- [[Coach Dashboard]]
- [[Calendar]]
- [[Payments]]
- [[Sessions]]
- [[Coach Verification]]

## Needs Review

- Frontend creation polish and exact draft/session planning UX should remain aligned with the current route implementation.
