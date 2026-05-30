---
type: business-rule
project: QuestLine
status: mapped
updated: 2026-05-28
---

# BR — Payment Activation

## Purpose

Define when a paid quest participant becomes operationally active in QuestLine MVP.

## Rule Summary

Payment activation is athlete-led. The athlete accepts the quest terms first, then enters the payment or placeholder-payment flow. A paid quest participant must not become fully active for operational use until the payment result activates the participant.

## Source Evidence

- `apps/api/src/athlete-quests/athlete-quests.service.ts` maps accepted terms for paid quests to `PENDING_PAYMENT` and returns checkout intent data.
- `apps/api/src/payments/payments.service.ts` applies placeholder payment results and activates a quest participant only after a successful paid result with accepted terms.
- `apps/api/src/coach-quests/coach-quests.service.ts` blocks coach activation from bypassing payment for paid quest participants.
- `apps/api/prisma/schema.prisma` links `Payment` to `QuestParticipant` and stores participant `status`, `paymentStatus`, `termsAcceptedAt`, and `activatedAt`.
- `Review/Review-MVP-14.02A-Payment-Quest-Enrollment-Alignment.md` and review fixes document payment-to-participant alignment and paid activation checks.

## Product Rule

For paid coach quests, accepting terms is necessary but not enough to become operationally active. The participant remains pending payment until a successful payment result changes the participant to active and paid.

For free or waived quests, accepted terms may activate the participant without a paid payment result when backend rules allow a waived participant.

Failed, overdue, refunded, or cancelled payment states must not leave the participant operationally active for a paid quest.

## Frontend Impact

The athlete quest flow should show terms acceptance before checkout. After payment or placeholder payment, the athlete should see the resulting payment and participation state.

Payment UI routes are not fully present in the inspected frontend route map, so payment screens should be treated as incomplete MVP UI until implemented or confirmed.

## Backend Impact

Backend services must keep payment and participant status synchronized in one controlled flow. Coach-side activation must not bypass the paid quest payment requirement.

## Data Model Impact

Relevant data model fields include `QuestParticipant.status`, `QuestParticipant.paymentStatus`, `QuestParticipant.termsAcceptedAt`, `QuestParticipant.activatedAt`, and `Payment.status`.

## Related

- [[Payment Activation]]
- [[Athlete Payments]]
- [[Quest System]]
- [[Attendance]]
- [[BR-Attendance-Paid-Only]]
- [[BR-Quest-Public-Private]]

## Needs Review

- Payment UI routes are still listed as missing or incomplete in the Obsidian frontend and MVP maps.
- The MVP uses placeholder payment behavior; real gateway behavior remains outside the confirmed source evidence.
- Payments backend status and taskline/UI status still need final reconciliation.
