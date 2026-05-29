---
type: concept
project: QuestLine
status: mapped
updated: 2026-05-29
---

# Coach Verification

## Purpose

Map the MVP coach verification flow that establishes trust before sensitive coach operations are allowed.

## Current MVP Status

Coach verification is source-backed in frontend routes, backend modules, admin review, and Prisma models. The flow includes coach submission, documents, selected sport disciplines, admin review, discipline approval, and sensitive action gating.

## Source-Backed Summary

Coach verification lives at `/coach/verification` on the frontend. The page loads current verification status and sport disciplines, then collects identity, address/contact, selected disciplines, documents, bank/Sheba information, and a review step.

Backend coach verification APIs are `GET /coach/verification/status` and `POST /coach/verification`. The backend ensures a coach profile and verification record exist, validates required documents, validates selected active sport disciplines, stores submitted profile fields, creates discipline approvals, replaces verification documents, and moves status to `PENDING_REVIEW`.

Required document evidence includes national ID plus either sport certificate or credential. Verification statuses include `DRAFT`, `PENDING_REVIEW`, `NEEDS_MORE_INFO`, `APPROVED`, `REJECTED`, and `SUSPENDED`.

Admin review is source-backed through `/admin/coach-verifications` and `/admin/coach-verifications/[id]`, backed by `AdminCoachVerificationsModule`. Admin review can approve, reject, request more information, suspend, and apply sport discipline decisions. Review actions write audit-log records.

Sensitive coach actions are gated by approved coach verification in backend services such as coach athletes, coach quests, coach sessions, attendance, payments, and renewal alerts. Frontend dashboard behavior follows the accepted rule: the dashboard can be visible before approval, while sensitive actions are gated behind verification CTA.

## Related Code Areas

- `apps/web/app/coach/verification/page.tsx`
- `apps/web/app/admin/coach-verifications/page.tsx`
- `apps/web/app/admin/coach-verifications/[id]/page.tsx`
- `apps/api/src/coach-verification/coach-verification.controller.ts`
- `apps/api/src/coach-verification/coach-verification.service.ts`
- `apps/api/src/admin-coach-verifications/admin-coach-verifications.controller.ts`
- `apps/api/src/admin-coach-verifications/admin-coach-verifications.service.ts`
- `apps/api/src/sport-disciplines/sport-disciplines.controller.ts`
- `apps/api/prisma/schema.prisma`

## Related Product Memory

- [[Admin Review]]
- [[Coach Dashboard]]
- [[Sport Disciplines]]
- [[Admin User Management]]
- [[BR-Coach-Dashboard-Gating]]
- [[ADR-Coach-Dashboard-Gating]]
- [[Frontend Routes Map]]
- [[Backend Modules Map]]

## Frontend Impact

Coach verification UI should keep the multi-step submission readable, show current verification status, and route unapproved coaches from gated actions back to verification.

## Backend Impact

Backend verification and admin review remain the source of truth for coach approval, discipline approval, required documents, review reasons, audit logging, and sensitive operation access.

## Needs Review

- Confirm final Persian microcopy for each rejected/needs-more-info/suspended state.
- Confirm the complete list of sensitive actions beyond the source-backed set.
- Confirm whether mobile verification placeholder work affects this flow later.
