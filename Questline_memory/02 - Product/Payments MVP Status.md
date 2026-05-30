---
type: product-status
project: QuestLine
area: payments
status: partial
updated: 2026-05-31
---

# Payments MVP Status

## Current Decision

[[ADR-Payments-Backend-Status]] is accepted.

Payments have a split MVP status:

- Backend foundation: present/source-backed.
- Frontend/product completion: incomplete and Needs Review.

## Backend Exists

Source-backed backend payment foundation includes:

- `Payment` schema/model.
- `PaymentsModule`.
- Coach and athlete payment APIs.
- Payment detail and status APIs with ownership checks.
- Payment status and quest participant activation alignment.
- Placeholder payment result behavior for MVP development/testing.

## Frontend Status (split as of 2026-05-31)

### Athlete frontend — done (this branch)

The athlete-side simple payment loop is complete enough to merge on `feature/simple-payments-backend`:

- Athlete sees quest payment state on quest detail.
- Athlete can accept quest terms.
- Athlete can continue to checkout.
- Athlete can use the placeholder checkout success/failure result.
- Paid/active participant state is visible on quest detail.

### Coach frontend — deferred

- Coach payment/subscription purchase and activation UI is deferred for now.
- Reasons: coach subscription purchase pages do not exist yet; building coach-side activation now would run ahead of the product foundation; coach payment views/status can be handled later after subscription/fundamental updates are clarified.
- Payment status/result pages for coach-side still need final frontend implementation when it resumes.
- Taskline/UI status reconciliation for coach-side is pending until that work resumes.

## Route Plan

See [[Payment Frontend Route Plan]].

Proposed MVP payment routes:

- `/coach/payments`
- `/athlete/payments`

Athlete quest payment/checkout should probably remain connected to `/athlete/quests/[id]` unless implementation confirms a separate checkout route.

## Next Development Task

Athlete payment frontend is implemented on this branch. Next direction: merge `feature/simple-payments-backend` after memory/session cleanup, then make fundamental project structure/product-flow adjustments, then resume remaining MVP tasks. Coach-side payment frontend is deferred until subscription/fundamental updates are clarified. Update [[Frontend Routes Map]], [[MVP Status Map]], and [[ADR-Frontend-Missing-Routes]] when coach-side resumes.

## MVP Scope Guardrail

Do not add QP, Wallet, Cash-out, Marketplace, escrow, real gateway, commission, or advanced economy logic as MVP payment scope.

## Related

- [[Payment Frontend Route Plan]]
- [[ADR-Payments-Backend-Status]]
- [[ADR-Frontend-Missing-Routes]]
- [[BR-Payment-Activation]]
- [[BR-Attendance-Paid-Only]]
- [[Frontend Routes Map]]
- [[Backend Modules Map]]
- [[MVP Status Map]]
