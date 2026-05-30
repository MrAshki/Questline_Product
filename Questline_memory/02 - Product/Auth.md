---
type: concept
project: QuestLine
status: mapped
updated: 2026-05-29
---

# Auth

## Purpose

Map authentication as the entry point for QuestLine MVP user identity, session handling, and role-gated app access.

## Current MVP Status

Auth is source-backed in the frontend route map, backend module map, and current app/API source. Login, register, me, refresh, logout, and select-role APIs are present. Login/register routes are implemented under the auth shell.

## Source-Backed Summary

Frontend auth routes include `/login`, `/register`, and `/role-selection`. Auth pages use `AuthShell` and do not use coach/athlete app navigation.

Register creates an initial user with email, mobile, password, and optional display name. The current register UI clears local auth state after registration and routes to `/login`; the backend `POST /auth/register` returns a safe user but no access token.

Login accepts email/mobile plus password. Backend login creates a `UserSession`, returns access and refresh tokens, and stores a hashed refresh token. The frontend stores the auth session and routes based on the returned user role.

Authenticated app areas use `RequireAuth`, `RequireRole`, and `RoleSelectionGuard`. Guests are redirected to `/login`; authenticated users without a role are redirected to `/role-selection`; role mismatch shows a locked state.

Session APIs include `GET /auth/me`, `POST /auth/refresh`, and `POST /auth/logout`. Refresh rotates refresh tokens and updates session expiry. Logout revokes the refresh token and marks the matching user session revoked.

## Related Code Areas

- `apps/web/app/login/page.tsx`
- `apps/web/app/register/page.tsx`
- `apps/web/app/role-selection/page.tsx`
- `apps/web/components/auth/index.tsx`
- `apps/api/src/auth/auth.controller.ts`
- `apps/api/src/auth/auth.service.ts`
- `apps/api/src/auth/auth.guard.ts`
- `apps/api/src/auth/auth-token.service.ts`
- `apps/api/src/users/users.service.ts`
- `apps/api/prisma/schema.prisma`

## Related Product Memory

- [[Role Selection]]
- [[Coach Dashboard]]
- [[Athlete Dashboard]]
- [[Frontend Routes Map]]
- [[Backend Modules Map]]
- [[Prisma Data Model Map]]
- [[MVP Status Map]]

## Frontend Impact

Frontend auth should keep login/register/role-selection in `AuthShell`, preserve guest and role redirects, and avoid showing app shells before identity and role are resolved.

## Backend Impact

Backend auth remains the source of truth for registration, password verification, session creation, token refresh, logout, and role selection authorization.

## Needs Review

- `/verify` is referenced in older UX/taskline material but is not present in the inspected app router.
- Mobile verification remains a placeholder/partial item in current MVP maps.
