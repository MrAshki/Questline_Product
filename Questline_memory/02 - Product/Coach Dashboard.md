---
type: concept
project: QuestLine
status: mapped
updated: 2026-05-29
---

# Coach Dashboard

## Purpose

Map the MVP coach dashboard behavior as an operational status and next-action surface, especially before coach approval.

## Current MVP Status

Coach dashboard routes exist at `/coach/dashboard` and `/coach/operations`. The accepted product decision is that the dashboard is visible before approval, while sensitive actions remain gated behind verification.

## Source-Backed Summary

The coach dashboard is not a full hard lock before approval. `ADR-Coach-Dashboard-Gating` accepts visible dashboard status plus gated sensitive actions. The dashboard loads coach verification status and shows next steps, including a verification CTA when the coach is not approved.

Sensitive actions are gated. Source-backed examples include creating or publishing quests, adding/inviting athletes, financial/payment operations, operational session management, and attendance operations. Backend services for coach quests, sessions, attendance, and payments enforce approved coach verification checks.

`/coach/operations` acts as the operations dashboard. It summarizes athletes, sessions, attendance, renewals/payments, and operational alerts. It loads renewal alerts only when verification is approved and gates operational links when the coach is not approved.

The current coach bottom navigation includes today, calendar, quest creation, operations, and profile. This makes dashboard work visible while preserving verification as the permission boundary for actions.

## Related Code Areas

- `apps/web/app/coach/dashboard/page.tsx`
- `apps/web/app/coach/operations/page.tsx`
- `apps/web/app/coach/quests/new/page.tsx`
- `apps/web/app/coach/quests/[id]/page.tsx`
- `apps/web/app/coach/quests/[id]/sessions/[sessionId]/page.tsx`
- `apps/web/components/shells/navigation/CoachBottomNav.tsx`
- `apps/api/src/coach-quests/coach-quests.service.ts`
- `apps/api/src/coach-sessions/coach-sessions.service.ts`
- `apps/api/src/attendance/attendance.service.ts`
- `apps/api/src/payments/payments.service.ts`

## Related Product Memory

- [[ADR-Coach-Dashboard-Gating]]
- [[BR-Coach-Dashboard-Gating]]
- [[Frontend Routes Map]]
- [[MVP Status Map]]
- [[Coach Verification]]
- [[Quest System]]
- [[Attendance]]
- [[Payments]]

## Frontend Impact

Coach dashboard UI should keep current status, next action, and locked reason visible. Verification CTA should route to `/coach/verification`. Operational actions should be disabled, redirected, or blocked with clear Persian microcopy until approval.

## Backend Impact

Backend remains the source of truth for sensitive operation permission. Frontend gating improves UX but does not replace approved-coach checks in quest, session, attendance, and payment services.

## Needs Review

- Confirm the complete list of gated coach actions beyond the minimum source-backed set.
- Confirm final route behavior for `/coach/operations` when coach verification is incomplete.
- Confirm final Persian microcopy for all gated dashboard actions.
