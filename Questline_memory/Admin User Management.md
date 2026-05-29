---
type: concept
project: QuestLine
area: admin
status: mapped
updated: 2026-05-29
---

# Admin User Management

## Purpose

Map the current MVP admin-side user management surface without overstating broader admin, reporting, audit, or moderation features as complete.

## Current MVP Status

Admin-side implementation is currently source-backed for coach verification review and limited admin settings/navigation. Broader admin user management remains Needs Review and is still listed as a remaining taskline area in [[MVP Status Map]].

## Source-Backed Summary

Admin access is role-gated to `SUPER_ADMIN` and `MODERATOR` in the current frontend admin pages and backend admin coach verification service. Login routes users with those roles to `/admin/coach-verifications`.

Implemented admin routes are focused on coach verification review:

- `/admin/coach-verifications` lists coach verification requests and supports status filtering/pagination.
- `/admin/coach-verifications/[id]` shows coach verification detail, coach profile/user data, selected sport disciplines, uploaded documents, and review controls.
- `/admin/settings` exists but states that admin settings are not built yet.

The backend admin module is `AdminCoachVerificationsModule`. It exposes `GET /admin/coach-verifications`, `GET /admin/coach-verifications/:id`, and `POST /admin/coach-verifications/:id/review`.

Admin review can approve, reject, request more information, or suspend coach verification. The service can also apply sport-discipline decisions and requires review reasons for negative/suspended/more-info outcomes. Review actions write an `AuditLog` entry for coach verification review.

This means the MVP admin user-management node should currently be understood as admin review/verification management, not as a complete general-purpose user administration console.

## Related Code Areas

- `apps/web/app/admin/coach-verifications/page.tsx`
- `apps/web/app/admin/coach-verifications/[id]/page.tsx`
- `apps/web/app/admin/settings/page.tsx`
- `apps/web/app/login/page.tsx`
- `apps/web/components/shells/index.tsx`
- `apps/web/components/shells/navigation/AdminBottomNav.tsx`
- `apps/api/src/admin-coach-verifications/admin-coach-verifications.controller.ts`
- `apps/api/src/admin-coach-verifications/admin-coach-verifications.service.ts`
- `apps/api/src/admin-coach-verifications/admin-coach-verifications.module.ts`
- `apps/api/prisma/schema.prisma`

## Related Product Memory

- [[Admin Review]]
- [[Coach Verification]]
- [[Coach Dashboard]]
- [[Frontend Routes Map]]
- [[Backend Modules Map]]
- [[Prisma Data Model Map]]
- [[MVP Status Map]]
- [[Audit Logs UI]]
- [[Admin Reports]]

## Frontend Impact

Admin frontend should stay focused on review operations that exist today. The route map supports coach verification list/detail and a placeholder admin settings page. There is no source-backed complete `/admin` landing route, rendered admin bottom navigation, general user list, reports UI, audit log UI, or moderation console yet.

## Backend Impact

Backend admin capability is source-backed for coach verification review and audit-log creation around review decisions. General user management APIs, reports APIs, moderation APIs, and audit-log browsing APIs were not found in the inspected admin backend surface and should remain Needs Review until implemented or mapped.

## Needs Review

- Confirm whether broader [[Admin User Management]] means a general user list/detail/status console or remains coach-verification-centered for MVP.
- Implement or map [[Admin Reports]] if still in MVP taskline scope.
- Implement or map [[Audit Logs UI]] if still in MVP taskline scope.
- Confirm moderation scope for `MODERATOR`; current source evidence uses it for admin coach verification review access.
- Confirm whether `/admin` should redirect to `/admin/coach-verifications`.
- Confirm final admin navigation behavior because `AdminBottomNav` currently returns `null`.
