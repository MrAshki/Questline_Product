---
type: map
project: QuestLine
area: frontend
status: mapped
updated: 2026-05-28
---

# Frontend Routes Map

## Purpose

Map the actual QuestLine Next.js App Router structure from the current frontend source. This map uses `apps/web/app` as the route source and `apps/web/components` for shell/navigation context.

## Source References Inspected

Read-only inspection was limited to:

- `apps/web/app`
- `apps/web/components`
- `apps/web/components/shells/index.tsx`
- `apps/web/components/shells/navigation/CoachBottomNav.tsx`
- `apps/web/components/shells/navigation/AthleteBottomNav.tsx`
- `apps/web/components/shells/navigation/AdminBottomNav.tsx`
- `apps/web/components/auth/index.tsx`

Ignored by scope:

- `.next`
- `node_modules`
- generated folders

## Public And Auth Routes

Actual App Router routes:

- `/` -> [[Landing Page]] using `PublicShell`.
- `/login` -> [[Auth]] / [[Login]] using [[AuthShell]].
- `/register` -> [[Auth]] / [[Register]] using [[AuthShell]].
- `/role-selection` -> [[Role Selection]] using [[AuthShell]].

Observed auth behavior:

- `RequireAuth` redirects guests to `/login`.
- `RequireRole` redirects guests to `/login` and authenticated users without a role to `/role-selection`.
- Login routes `COACH` to `/coach/dashboard`, `ATHLETE` to `/athlete/dashboard`, and `SUPER_ADMIN`/`MODERATOR` to `/admin/coach-verifications`.
- Role selection currently offers `COACH` and `ATHLETE`, then routes to `/coach/dashboard` or `/athlete/dashboard`.

Needs Review:

- `/verify` is not present in the inspected app router.
- `/features`, `/pricing`, `/about`, and `/contact` are not present in the inspected app router.

## Coach Routes

Actual App Router routes:

- `/coach` -> redirects to `/coach/dashboard`.
- `/coach/dashboard` -> [[Coach Dashboard]] / [[Coach Today]].
- `/coach/calendar` -> [[Calendar]].
- `/coach/operations` -> [[Coach Operations Dashboard]].
- `/coach/verification` -> [[Coach Verification]].
- `/coach/follow-requests` -> [[Follow System]] / [[Coach Follow Requests]].
- `/coach/athletes` -> [[Athlete Management]].
- `/coach/athletes/[id]` -> [[Coach Athlete Detail]].
- `/coach/athletes/profiles/[id]` -> [[Athlete Profile]] preview for coach context.
- `/coach/sessions` -> [[Sessions]].
- `/coach/sessions/new` -> [[Session Creation]].
- `/coach/sessions/[id]` -> [[Session Detail]].
- `/coach/attendance` -> [[Attendance]].
- `/coach/quests` -> [[Quest System]].
- `/coach/quests/new` -> [[Quest Creation]].
- `/coach/quests/[id]` -> [[Coach Quest Workspace]].
- `/coach/quests/[id]/sessions/[sessionId]` -> [[Quest Sessions]] / [[Attendance]].
- `/coach/profile` -> [[Coach Profile]] / [[Profiles]].
- `/coach/profile/settings` -> [[Coach Settings]].
- `/coach/profile/settings/edit` -> [[Coach Profile Edit]].
- `/coach/support/session-cancellation` -> [[Session Cancellation Support]].

Coach shell/navigation from components:

- [[CoachAppShell]] uses bottom navigation with `/coach/dashboard`, `/coach/calendar`, `/coach/quests/new`, `/coach/operations`, and `/coach/profile`.
- The coach account settings link points to `/coach/profile/settings`.
- `/coach/operations` is also active for `/coach/quests` and most quest detail routes, while `/coach/quests/new` is treated as its own create action.

Needs Review:

- No actual `/coach/payments` route exists in the inspected app router, even though [[Payments]] is an MVP area.
- No actual `/coach/messages` route exists in the inspected app router, even though [[Messaging]] is an MVP area.
- No actual `/coach/athletes/invite` route exists; invite appears to be handled from the athletes area rather than a standalone route.

## Athlete Routes

Actual App Router routes:

- `/athlete` -> redirects to `/athlete/dashboard`.
- `/athlete/dashboard` -> [[Athlete Dashboard]].
- `/athlete/calendar` -> [[Calendar]].
- `/athlete/invites` -> [[Athlete Invites]].
- `/athlete/relationships/[id]/setup` -> [[Relationship Setup]].
- `/athlete/sessions` -> [[Sessions]].
- `/athlete/sessions/[id]` -> [[Session Detail]].
- `/athlete/quests` -> [[Quest System]].
- `/athlete/quests/[id]` -> [[Quest Detail]].
- `/athlete/coaches/[id]` -> [[Coach Profile]] view from athlete context.
- `/athlete/profile` -> [[Athlete Profile]] / [[Profiles]].
- `/athlete/settings` -> [[Athlete Settings]].

Athlete shell/navigation from components:

- [[AthleteAppShell]] uses bottom navigation with `/athlete/dashboard`, `/athlete/calendar`, `/athlete/quests`, and `/athlete/settings`.
- The `/athlete/quests` nav item is active for athlete quests and athlete sessions routes.
- The `/athlete/settings` nav item is active for `/athlete/settings` and `/athlete/profile`.
- The athlete account settings link points to `/athlete/settings`.

Needs Review:

- No actual `/athlete/payments` route exists in the inspected app router, even though [[Payments]] and [[Athlete Payments]] are MVP areas.
- No actual `/athlete/messages` route exists in the inspected app router, even though [[Messaging]] is an MVP area.
- No actual `/athlete/quests/[id]/checkout` route exists; checkout may be handled through API state or a route not yet implemented.

## Admin Routes

Actual App Router routes:

- `/admin/coach-verifications` -> [[Admin Review]] / [[Coach Verification Review List]].
- `/admin/coach-verifications/[id]` -> [[Coach Verification Review Detail]].
- `/admin/settings` -> [[Admin Settings]].

Admin shell/navigation from components:

- [[AdminShell]] uses `/admin/settings` as the account settings route.
- `AdminBottomNav` currently returns `null`.
- `adminBottomNavItems` contains `/admin/coach-verifications`, but the bottom nav is not rendered.

Needs Review:

- No actual `/admin` route exists in the inspected app router.
- Admin navigation is minimal and may be intentionally desktop-first or unfinished.

## Route Groups By Product Area

- [[Auth]]: `/`, `/login`, `/register`, `/role-selection`.
- [[Coach Dashboard]]: `/coach`, `/coach/dashboard`, `/coach/operations`.
- [[Athlete Dashboard]]: `/athlete`, `/athlete/dashboard`.
- [[Coach Verification]]: `/coach/verification`, `/admin/coach-verifications`, `/admin/coach-verifications/[id]`.
- [[Profiles]]: `/coach/profile`, `/coach/profile/settings`, `/coach/profile/settings/edit`, `/coach/athletes/profiles/[id]`, `/athlete/profile`, `/athlete/settings`, `/athlete/coaches/[id]`.
- [[Quest System]]: `/coach/quests`, `/coach/quests/new`, `/coach/quests/[id]`, `/coach/quests/[id]/sessions/[sessionId]`, `/athlete/quests`, `/athlete/quests/[id]`.
- [[Sessions]]: `/coach/sessions`, `/coach/sessions/new`, `/coach/sessions/[id]`, `/athlete/sessions`, `/athlete/sessions/[id]`.
- [[Attendance]]: `/coach/attendance`, `/coach/quests/[id]/sessions/[sessionId]`.
- [[Calendar]]: `/coach/calendar`, `/athlete/calendar`.
- [[Payments]]: Needs Review because payment UI routes are not present.
- [[Messaging]]: Needs Review because message UI routes are not present.

## Needs Review

- Payment UI route implementation for [[Coach Payments]] and [[Athlete Payments]].
- Messaging UI route implementation for coach and athlete message flows.
- Whether `/verify` is intentionally removed or still expected for mobile verification placeholder work.
- Whether public marketing routes are intentionally out of this repo state or still expected later.
- Whether `/admin` should redirect to `/admin/coach-verifications` like `/coach` and `/athlete` redirects do.
