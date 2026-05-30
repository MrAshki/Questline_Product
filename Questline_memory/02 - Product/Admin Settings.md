---
type: concept
project: QuestLine
area: admin
status: partial
updated: 2026-05-29
---

# Admin Settings

## Purpose

Admin Settings is the admin-side settings surface for QuestLine. In the current source it exists as a protected route, but it is not yet a completed admin management feature.

## Current MVP Status

Partial. The route exists and is role-gated for admin roles, but the page content states that admin settings are not built yet.

## Source-Backed Summary

- Frontend route `/admin/settings` exists.
- The page uses `AdminShell`.
- Access is gated with `RequireRole` for `SUPER_ADMIN` and `MODERATOR`.
- The page links back to `/admin/coach-verifications`.
- Current page content is a placeholder saying admin settings are not built yet.
- No source-backed backend settings API was identified for this page in the inspected memory/source context.

## Related Routes

- `/admin/settings`
- `/admin/coach-verifications`

## Related Code Areas

- `apps/web/app/admin/settings/page.tsx`
- `apps/web/components/auth/index.tsx`
- `apps/web/components/shells/index.tsx`

## Related Product Memory

- [[Admin User Management]]
- [[Admin Review]]
- [[Role Access Review]]
- [[Coach Verification]]
- [[Needs Review]]

## Frontend Impact

Admin Settings should remain a minimal guarded placeholder until actual admin settings behavior is implemented and mapped. It should not imply broader admin management, reporting, moderation, or audit-log UI is complete.

## Backend Impact

No dedicated backend settings behavior is source-backed for this page. Backend impact remains Needs Review until a settings API or admin configuration model exists.

## Needs Review

- Define the intended admin settings scope.
- Confirm whether admin settings should include account settings, moderation settings, safety review, audit-log access, or notification/admin preferences.
- Confirm whether this route should remain visible while placeholder-only.
