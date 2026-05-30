---
type: product-plan
project: QuestLine
area: payments
status: proposed
updated: 2026-05-28
---

# Payment Frontend Route Plan

## Purpose

Define the proposed MVP frontend route plan for QuestLine payment surfaces without changing backend scope or introducing non-MVP payment concepts.

## Current Payment Status

[[ADR-Payments-Backend-Status]] is accepted: backend payment foundation is present/source-backed, while frontend/product completion remains incomplete.

Current route inspection in [[Frontend Routes Map]] shows no complete dedicated `/coach/payments` or `/athlete/payments` route. Payment UI is therefore the next MVP completion gap.

## Proposed MVP Routes

- `/coach/payments`
- `/athlete/payments`

Athlete quest payment/checkout should probably remain connected to `/athlete/quests/[id]` for the quest detail and terms flow, unless implementation chooses a separate checkout surface. Source evidence includes API checkout URL strings, but route inspection does not show an implemented checkout route yet.

## Coach Payment UI

The coach payment UI should show:

- athlete payment status
- quest/payment relationship when available
- payment list/detail/status
- clear states for pending, paid, failed, cancelled, refunded, and overdue payments

Coach payment actions must respect coach verification and backend authorization rules.

## Athlete Payment UI

The athlete payment UI should show:

- the athlete's own payments
- payment status
- linked quest when available
- next action for pending payment
- placeholder payment result action only where the MVP backend supports it

## Quest Checkout Surface

Quest payment should stay connected to the athlete quest flow:

- Athlete accepts quest terms from the quest detail flow.
- Pending paid quests expose a payment next action.
- The route plan should avoid inventing a real gateway flow.

Needs Review: whether checkout is a state inside `/athlete/quests/[id]`, a dedicated `/athlete/payments/[paymentId]/checkout` route, or another MVP surface.

## Placeholder Payment Result UX

Placeholder payment result UX is MVP/dev-only. It is not a real gateway, escrow flow, wallet flow, or advanced economy flow.

The UI should make the placeholder nature clear and only expose placeholder success/failure where the backend supports it.

## Route-to-API Mapping

Proposed frontend route to source-backed API mapping:

- `/coach/payments` -> `GET /coach/payments`
- `/coach/payments` payment creation/status areas -> `POST /coach/payments`, `PATCH /coach/payments/:id/status`
- `/athlete/payments` -> `GET /athlete/payments`
- payment detail surface -> `GET /payments/:id`
- athlete placeholder result action -> `POST /athlete/payments/:id/placeholder-result`
- quest checkout trigger from quest detail -> `POST /athlete/quests/:questId/checkout`

## Navigation Placement

- Coach payment route likely belongs under operations, profile/settings, or a finance area.
- Athlete payment route likely belongs under profile/settings or a dashboard/payment entry.
- Exact navigation placement remains Needs Review because the current source UI does not define final payment navigation.

## Out Of Scope

- real gateway
- QP
- wallet
- cash-out
- marketplace
- escrow
- commission
- advanced economy logic

## Next Development Task

Implement MVP payment frontend routes/surfaces for coach and athlete payment flows, then update [[Frontend Routes Map]], [[MVP Status Map]], [[Payments MVP Status]], and [[ADR-Frontend-Missing-Routes]].

## Related

- [[Payments MVP Status]]
- [[ADR-Payments-Backend-Status]]
- [[ADR-Frontend-Missing-Routes]]
- [[BR-Payment-Activation]]
- [[BR-Attendance-Paid-Only]]
- [[Frontend Routes Map]]
- [[Backend Modules Map]]
