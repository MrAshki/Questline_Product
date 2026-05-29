---
type: route
project: QuestLine
area: auth
status: mapped
updated: 2026-05-29
---

# Register

## Purpose

Register is the account-creation route for the QuestLine MVP. It starts the identity flow, then sends the user to [[Login]] before [[Role Selection]].

## Source-Backed Summary

- Frontend route: `/register`.
- The register page uses `AuthShell`, not coach or athlete app navigation.
- The form collects email, mobile, password, and optional display name.
- The backend endpoint is `POST /auth/register`.
- Backend registration checks duplicate email/mobile, hashes the password, creates the user, and returns a safe user object.
- Registration is tokenless in current source: it does not return access or refresh tokens.
- After successful registration, the frontend clears local auth state and routes to `/login`.

## Related Code Areas

- `apps/web/app/register/page.tsx`
- `apps/api/src/auth/auth.controller.ts`
- `apps/api/src/auth/auth.service.ts`
- `apps/api/src/auth/dto/register.dto.ts`

## Related Product Memory

- [[Auth]]
- [[Login]]
- [[Role Selection]]
- [[Frontend Routes Map]]
- [[Backend Modules Map]]

## Needs Review

- Mobile verification is referenced as a placeholder elsewhere and is not completed by the current registration route.
