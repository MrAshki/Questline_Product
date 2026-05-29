---
type: product-status
project: QuestLine
area: payments
status: partial
updated: 2026-05-28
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

## Frontend Incomplete

Current route inspection does not show complete dedicated payment UI routes/surfaces:

- Coach payment UI route is missing/incomplete.
- Athlete payment UI route is missing/incomplete.
- Payment status/result pages or surfaces need final frontend implementation.
- Taskline/UI status still needs reconciliation after frontend work is mapped.

## Route Plan

See [[Payment Frontend Route Plan]].

Proposed MVP payment routes:

- `/coach/payments`
- `/athlete/payments`

Athlete quest payment/checkout should probably remain connected to `/athlete/quests/[id]` unless implementation confirms a separate checkout route.

## Next Development Task

Implement MVP payment frontend routes/surfaces for coach and athlete flows, then update [[Frontend Routes Map]], [[MVP Status Map]], and [[ADR-Frontend-Missing-Routes]].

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
