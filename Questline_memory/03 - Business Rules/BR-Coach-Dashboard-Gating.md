---
type: business-rule
project: QuestLine
status: mapped
updated: 2026-05-28
---

# BR — Coach Dashboard Gating

## Purpose

Define MVP behavior for coach dashboard visibility and sensitive action gating before coach verification approval.

## Rule Summary

The coach dashboard is visible before full coach verification/approval. The coach can see current verification/status and the next required action. Sensitive operational actions remain gated until verification/approval is complete.

## Source Evidence

- [[ADR-Coach-Dashboard-Gating]] accepts the visible-dashboard-with-gated-actions direction.
- Current frontend behavior shows the coach dashboard with verification status and gated actions.
- Backend services such as payments, coach quests, coach athletes, and coach sessions enforce approved-coach checks for sensitive operations where source-backed.
- Older documentation mentioned a full dashboard lock; that direction is superseded by the accepted ADR.

## Product Rule

A coach may view the dashboard before approval, but may not perform sensitive operational actions until verification/approval is complete.

Sensitive actions include, at minimum:

- creating or publishing quests
- adding or inviting athletes
- financial/payment operations
- operational session management

When an unverified or incomplete coach tries to use a sensitive action, the UI should show a clear verification CTA, preferably labeled `احراز هویت`, and route to the verification/document upload flow.

## Frontend Impact

Frontend should show dashboard status, next action, and verification CTA for unverified coaches. Sensitive actions should be disabled, redirected, or blocked with clear Persian microcopy.

## Backend Impact

Backend remains the source of truth. Approved-coach checks must continue to enforce sensitive operation permissions even when frontend gating is present.

## Data Model Impact

Relevant data model areas include coach profile verification status and admin review state. No new MVP data model rule is introduced by this decision.

## Related

- [[Coach Dashboard]]
- [[Coach Verification]]
- [[ADR-Coach-Dashboard-Gating]]
- [[Payment Activation]]
- [[Quest System]]

## Needs Review

- Confirm the complete list of gated actions beyond the minimum set.
- Confirm final Persian microcopy for all gated action states.
- Confirm exact route behavior for `/coach/operations` when coach verification is incomplete.
