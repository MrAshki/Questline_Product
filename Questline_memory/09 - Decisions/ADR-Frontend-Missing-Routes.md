---
type: adr
project: QuestLine
status: proposed
updated: 2026-05-28
---

# ADR — Frontend Missing Routes

## Context

The current frontend route map was corrected to use `apps/web/app` as the actual Next.js App Router source. Route inspection found core MVP routes for auth, coach dashboard, athlete dashboard, quest system, sessions, attendance, calendar, profiles, coach verification, and admin review.

The same inspection did not find dedicated payment UI routes or messaging routes.

[[ADR-Payments-Backend-Status]] is accepted as a split status: payment backend foundation is present/source-backed, while frontend/product completion remains incomplete. [[Payment Frontend Route Plan]] proposes `/coach/payments` and `/athlete/payments` as MVP payment routes.

## Problem

Payment and messaging are both MVP areas, but missing frontend routes can be mistaken for backend absence or product scope removal. The project needs a decision note that classifies these as frontend/MVP completion gaps.

## Options Considered

1. Treat missing frontend payment and messaging routes as proof that the product areas are out of MVP.
2. Treat missing frontend routes as backend failures.
3. Treat missing frontend payment and messaging routes as frontend completion gaps while preserving their MVP scope and backend/source status separately.

## Current Decision

Proposed: use option 3.

Missing payment UI routes and messaging routes should be tracked as frontend/MVP completion gaps. The payment route direction is now proposed in [[Payment Frontend Route Plan]], but this ADR remains proposed because messaging route direction is unresolved and exact payment navigation placement still needs review.

## Consequences

- The route map remains accurate to the actual `apps/web/app` structure.
- Payment route gaps are tracked separately from accepted backend payment foundation status.
- Messaging can stay in MVP scope while still being marked incomplete.
- Documentation avoids reviving the stale `apps/web/src/app` route-tree problem.

## Frontend Impact

Dedicated coach and athlete payment routes are missing or incomplete. The proposed payment route plan is `/coach/payments` and `/athlete/payments`.

Messaging routes for coach and athlete flows are also missing or incomplete.

The frontend route map should remain the source of truth for current route presence until new route inspection updates it.

## Backend Impact

This ADR does not declare backend failure. Payment backend foundation is accepted as present in [[ADR-Payments-Backend-Status]]. Messaging backend remains listed as incomplete in the broader MVP maps unless source evidence later shows otherwise.

## Product Impact

Payment UI and messaging are still MVP completion items. Future-scope features must not be added to fill these gaps unless explicitly marked out-of-MVP or future.

## Related

- [[Payment Frontend Route Plan]]
- [[Frontend Routes Map]]
- [[MVP Status Map]]
- [[Payments MVP Status]]
- [[Payments]]
- [[Messaging]]
- [[Athlete Payments]]
- [[Coach Payments]]
- [[Coach Dashboard]]
- [[Athlete Dashboard]]
- [[ADR-Payments-Backend-Status]]

## Needs Review

- Confirm exact navigation placement for `/coach/payments`.
- Confirm exact navigation placement for `/athlete/payments`.
- Confirm whether athlete checkout stays inside `/athlete/quests/[id]` or uses a dedicated checkout route.
- Confirm payment status/result pages or surfaces.
- Confirm the messaging backend, consent model, and coach/athlete message UI route plan.
- Confirm whether any existing dashboard payment/message placeholders should link to future routes or remain non-routing placeholders.
