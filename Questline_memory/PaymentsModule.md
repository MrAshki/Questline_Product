---
type: architecture
project: QuestLine
area: backend
status: mapped
updated: 2026-05-29
---

# PaymentsModule

## Purpose

PaymentsModule is the NestJS backend module for simple MVP payments. This page documents the technical module surface, not a product rule.

## Source-Backed Summary

- `PaymentsModule` imports `AuthModule` and `PrismaModule`.
- It registers `PaymentsController` and `PaymentsService`.
- Payment routes are protected by `AuthGuard`.
- Coach APIs include create payment, list coach payments, and update payment status.
- Athlete APIs include list athlete payments and apply a placeholder payment result.
- Shared payment detail access is scoped to the owning coach or matching athlete identity.
- Payments can target exactly one coach-athlete connection or quest participant.
- Payment status changes synchronize quest participant status/payment status for quest-linked payments.
- Placeholder payment result can mark eligible athlete payments paid or failed while frontend payment integration remains incomplete.

## Related Code Areas

- `apps/api/src/payments/payments.module.ts`
- `apps/api/src/payments/payments.controller.ts`
- `apps/api/src/payments/payments.service.ts`
- `apps/api/src/payments/dto/create-payment.dto.ts`
- `apps/api/src/payments/dto/list-payments.dto.ts`
- `apps/api/src/payments/dto/placeholder-payment-result.dto.ts`
- `apps/api/src/payments/dto/update-payment-status.dto.ts`

## Related Product Memory

- [[Payments]]
- [[Payment Activation]]
- [[Quest Enrollment]]
- [[Payments MVP Status]]
- [[Payment Frontend Route Plan]]

## Needs Review

- Frontend coach/athlete payment routes remain incomplete.
- [[Placeholder Payment Result]] remains Needs Review until frontend payment-result surfaces are finalized.
