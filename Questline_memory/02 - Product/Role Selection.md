---
type: concept
project: QuestLine
status: mapped
updated: 2026-05-29
---

# Role Selection

## Purpose

Map the post-auth role selection flow that turns a newly authenticated user into a coach or athlete account path.

## Current MVP Status

Role selection is source-backed in frontend and backend. The current self-selectable roles are `COACH` and `ATHLETE`.

## Source-Backed Summary

The backend `SelectRoleDto` only permits `ATHLETE` and `COACH` as self-selectable roles. `POST /auth/select-role` requires auth and rejects selection when a user already has a role.

When a role is selected, `UsersService.selectRole` sets the user role and marks the user active. Selecting `COACH` ensures a coach profile exists; selecting `ATHLETE` ensures an athlete profile exists.

The frontend `/role-selection` route offers only coach and athlete choices. After successful selection, coach users route to `/coach/dashboard`; athlete users route to `/athlete/dashboard`.

Auth guards redirect authenticated users without a role to `/role-selection`. Login also routes users without a role to `/role-selection`.

Admin roles exist in the broader schema and login routing, but they are not self-selectable in this flow.

## Related Code Areas

- `apps/web/app/role-selection/page.tsx`
- `apps/web/app/login/page.tsx`
- `apps/web/components/auth/index.tsx`
- `apps/api/src/auth/auth.controller.ts`
- `apps/api/src/auth/auth.service.ts`
- `apps/api/src/auth/dto/select-role.dto.ts`
- `apps/api/src/users/users.service.ts`
- `apps/api/prisma/schema.prisma`

## Related Product Memory

- [[Auth]]
- [[Coach Dashboard]]
- [[Athlete Dashboard]]
- [[Coach Verification]]
- [[Frontend Routes Map]]
- [[Backend Modules Map]]
- [[Prisma Data Model Map]]

## Frontend Impact

Role selection UI should keep choices limited to coach and athlete. After selection, the UI should route to the appropriate dashboard and let downstream pages show verification/setup next steps.

## Backend Impact

Backend role selection must continue to restrict self-selection to `COACH` and `ATHLETE`, prevent role changes after selection, and create the matching profile foundation.

## Needs Review

- Confirm whether any future admin/user-role assignment UI should be separate from self-service role selection.
- Confirm whether mobile verification should happen before or after role selection if that placeholder is implemented later.
