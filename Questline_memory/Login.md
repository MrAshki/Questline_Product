---
type: route
project: QuestLine
area: auth
status: mapped
updated: 2026-05-29
---

# Login

## Purpose

Login is the returning-user entry route for QuestLine MVP. It resolves identity and routes users into [[Role Selection]], [[Coach Dashboard]], [[Athlete Dashboard]], or admin review surfaces based on role.

## Source-Backed Summary

- Frontend route: `/login`.
- Backend endpoint: `POST /auth/login`.
- Login accepts email/mobile plus password.
- The backend validates credentials, creates a user session, stores a hashed refresh token, and returns access and refresh tokens.
- The frontend stores the returned auth session and routes users by role.
- Users without a selected role are sent to [[Role Selection]].

## Related Code Areas

- `apps/web/app/login/page.tsx`
- `apps/api/src/auth/auth.controller.ts`
- `apps/api/src/auth/auth.service.ts`
- `apps/web/components/auth/index.tsx`

## Related Product Memory

- [[Auth]]
- [[Register]]
- [[Role Selection]]
- [[Role Access Review]]

## Needs Review

- Password recovery and account recovery are not mapped here.
