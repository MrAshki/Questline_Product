---
type: concept
project: QuestLine
status: mapped
updated: 2026-05-29
---

# Payments

## Purpose

Map the MVP simple payments area without promoting future economy concepts into scope.

## Current MVP Status

Payments have a split MVP status:

- Backend foundation is present/source-backed.
- Frontend payment routes and full product surfaces are incomplete and Needs Review.

See [[Payments MVP Status]] and [[Payment Frontend Route Plan]].

## Source-Backed Summary

Backend payment foundation includes the `Payment` Prisma model, `PaymentsModule`, coach and athlete payment APIs, payment detail/status APIs with ownership checks, placeholder payment result behavior, and payment-to-quest-participant activation alignment.

The backend exposes:

- `POST /coach/payments`
- `GET /coach/payments`
- `GET /athlete/payments`
- `GET /payments/:id`
- `POST /athlete/payments/:id/placeholder-result`
- `PATCH /coach/payments/:id/status`

Payment activation is tied to quest participant state. Paid quest participants must accept terms before checkout/payment can activate them. A successful paid result activates the participant as `ACTIVE` and `PAID`; failed, overdue, refunded, or cancelled payment states do not leave a paid quest participant operationally active.

Frontend payment completion is not present as dedicated routes in the current route map. There is no implemented `/coach/payments` or `/athlete/payments` route. Current coach/athlete dashboard and quest surfaces reference payment state or payment placeholders, but the full MVP payment UI remains incomplete.

MVP payment scope is simple payments only. QP, Wallet, cash-out, marketplace, escrow, real gateway, commission, and advanced economy logic remain out of MVP.

## Related Code Areas

- `apps/api/src/payments/payments.controller.ts`
- `apps/api/src/payments/payments.service.ts`
- `apps/api/src/athlete-quests/athlete-quests.controller.ts`
- `apps/api/src/athlete-quests/athlete-quests.service.ts`
- `apps/api/src/coach-quests/coach-quests.service.ts`
- `apps/api/prisma/schema.prisma`
- `apps/web/app/coach/operations/page.tsx`
- `apps/web/app/athlete/dashboard/page.tsx`
- `apps/web/app/athlete/quests/[id]/page.tsx`
- `apps/web/app/coach/quests/[id]/page.tsx`

## Related Product Memory

- [[Payments MVP Status]]
- [[Payment Frontend Route Plan]]
- [[ADR-Payments-Backend-Status]]
- [[ADR-Frontend-Missing-Routes]]
- [[BR-Payment-Activation]]
- [[BR-Attendance-Paid-Only]]
- [[Quest System]]
- [[Attendance]]

## Frontend Impact

Dedicated coach and athlete payment routes/surfaces need implementation or final confirmation. Proposed MVP routes are `/coach/payments` and `/athlete/payments`, with checkout/status/result behavior still Needs Review.

## Backend Impact

Backend payment foundation should remain the source of truth for payment ownership, status changes, placeholder result behavior, and quest participant activation. Coach payment actions require approved coach verification.

## Needs Review

- Confirm final coach payment route and navigation placement.
- Confirm final athlete payment route and navigation placement.
- Confirm whether checkout stays inside `/athlete/quests/[id]`, uses `/athlete/payments/[paymentId]/checkout`, or uses another MVP surface.
- Confirm payment status/result pages or surfaces.
- Reconcile taskline/UI status after frontend payment routes are implemented.
