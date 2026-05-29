---
type: adr
project: QuestLine
status: accepted
updated: 2026-05-28
---

# ADR — Payments Backend Status

## Context

QuestLine MVP includes simple payments. Source-backed evidence shows a backend payment foundation: `Payment` schema/model, `PaymentsModule`, payment APIs, payment status handling, quest participant activation alignment, and placeholder payment result behavior for MVP development/testing.

The product area is still not fully complete because frontend payment routes/surfaces are missing or incomplete and taskline/UI status needs reconciliation.

## Problem

The project needs a clear split payment status. Treating payments as fully complete overstates the product state, while treating payments as absent ignores existing backend work.

## Options Considered

1. Mark payments fully complete because backend payment evidence exists.
2. Mark payments incomplete because payment UI routes are missing or incomplete.
3. Split the status: backend payment foundation is present/source-backed, while frontend/product completion remains incomplete.

## Current Decision

Accepted: use option 3.

Backend payment foundation is present and source-backed. Full MVP payment product completion is not done until payment UI routes/surfaces are implemented and taskline/UI status is reconciled.

Current split status:

- Backend: present/source-backed.
- Frontend/Product completion: incomplete and Needs Review.

## Consequences

- Backend payment evidence is preserved accurately.
- Missing payment UI routes remain visible as an MVP completion issue.
- Payment status pages/surfaces can be planned without reopening backend foundation status.
- Documentation avoids introducing QP, Wallet, Cash-out, Marketplace, escrow, real gateway, commission, or advanced economy logic into MVP.

## Frontend Impact

Coach payment UI, athlete payment UI, checkout/result surfaces, and payment status pages remain incomplete until implemented and route-mapped.

## Backend Impact

Backend payment schema, module, APIs, status handling, placeholder result behavior, and quest participant activation alignment are documented as present/source-backed.

## Product Impact

Payments remain an MVP product area, but the product area is not fully complete until frontend payment surfaces and taskline/UI status are reconciled.

## Related

- [[Payments MVP Status]]
- [[Payments]]
- [[Simple Payments]]
- [[Payment Activation]]
- [[Athlete Payments]]
- [[Coach Payments]]
- [[BR-Payment-Activation]]
- [[BR-Attendance-Paid-Only]]
- [[Backend Modules Map]]
- [[Frontend Routes Map]]
- [[MVP Status Map]]
- [[ADR-Frontend-Missing-Routes]]

## Needs Review

- Confirm final frontend payment routes for coach and athlete payment flows.
- Confirm payment status/result surfaces and placeholder payment result UX.
- Reconcile taskline/UI status after frontend payment surfaces are implemented.
