---
type: adr
project: QuestLine
status: accepted
updated: 2026-05-28
---

# ADR — Coach Dashboard Gating

## Context

QuestLine MVP requires coach verification before sensitive coach operations. Earlier documentation described the coach dashboard as locked until admin approval, while later source-backed direction and current frontend behavior support showing the dashboard before approval with sensitive actions gated.

This ADR supersedes the older full-dashboard-lock direction.

## Problem

The product needs one clear rule for what an unverified or incomplete coach can see and do before approval.

## Options Considered

1. Lock the entire coach dashboard until coach verification is approved.
2. Show the coach dashboard before approval as a status and next-step surface, but gate sensitive actions behind verification CTAs.
3. Show all dashboard actions before approval and rely only on backend rejection.

## Current Decision

Accepted: use option 2.

The coach dashboard is visible before full coach verification/approval. The coach can see the dashboard, understand current verification/status, and see the next required action.

Sensitive operational actions remain gated until verification/approval is complete. Sensitive actions include, at minimum, creating or publishing quests, adding or inviting athletes, financial/payment operations, and operational session management.

When an unverified or incomplete coach tries to use a sensitive action, the UI should show a clear verification CTA, preferably labeled in Persian as `احراز هویت`, and route the coach to the verification/document upload flow.

## Consequences

- Coaches are not blocked from seeing status and next steps.
- Operational permissions remain protected until verification is complete.
- Documentation should distinguish dashboard visibility from action permission.
- Older locked-dashboard notes should be treated as superseded by this accepted decision.

## Frontend Impact

The frontend should show the coach dashboard, verification status, and verification CTA before approval. Sensitive actions should be disabled, redirected, or blocked with clear microcopy and a route to verification/document upload.

## Backend Impact

Backend services must continue enforcing approved-coach checks for sensitive operations. Frontend gating improves UX but does not replace backend authorization.

## Product Impact

This keeps the MVP onboarding experience practical while preserving trust and operational safety around coach actions.

## Related

- [[Coach Dashboard]]
- [[Coach Verification]]
- [[BR-Coach-Dashboard-Gating]]
- [[Frontend Routes Map]]
- [[MVP Status Map]]
- [[Review Index]]

## Needs Review

- Confirm the complete list of all gated actions beyond the minimum set in this ADR.
- Confirm final Persian microcopy for all blocked/disabled states.
- Confirm exact route behavior for `/coach/operations` when coach verification is incomplete.
