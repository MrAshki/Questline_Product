---
type: map
project: QuestLine
area: backend
status: mapped
updated: 2026-05-28
---

# Backend Modules Map

## Purpose

Map the NestJS backend modules, controller surfaces, and source-backed rule boundaries for QuestLine MVP.

## Source References Inspected

- `apps/api/src/app.module.ts`
- `apps/api/src/**/{*.module.ts,*.controller.ts,*.service.ts,*.dto.ts}` by read-only search
- `apps/api/prisma/schema.prisma`
- `Review/*.md`

## Module Graph

- [[Auth]]: `AuthModule`
  - API: `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/select-role`
  - Connects [[User]], [[User Session]], [[Refresh Token]], [[Role Selection]].

- [[Coach Verification]]: `CoachVerificationModule`
  - API: `GET /coach/verification/status`, `POST /coach/verification`
  - Connects [[Coach Profile]], [[Coach Verification Document]], [[Sport Discipline Approval]].

- [[Admin Review]]: `AdminCoachVerificationsModule`
  - API: `GET /admin/coach-verifications`, `GET /admin/coach-verifications/:id`, `POST /admin/coach-verifications/:id/review`
  - Connects [[Coach Verification]], [[Coach Sport Discipline Approval]], [[Audit Logs]].

- [[Coach Athletes]]: `CoachAthletesModule`
  - API: `GET /coach/athletes`, `POST /coach/athletes`, `GET /coach/athletes/:id`, `PATCH /coach/athletes/:id`, `DELETE /coach/athletes/:id`
  - Connects [[Coach-athlete Relationship]], [[Athlete Management]], [[Renewal Alerts]].

- [[Athlete Invites]]: `AthleteInvitesModule`
  - API: `GET /athlete/invites`, `POST /athlete/invites/:id/respond`
  - Connects [[Athlete Invites]], [[Relationship Setup]].

- [[Relationship Setup]]: `AthleteRelationshipSetupModule`
  - API: `GET /athlete/relationships/:id/setup`, `POST /athlete/relationships/:id/setup`
  - Source-backed condition: setup is available for `PENDING_SETUP` connections.

- [[Quest System]]: `CoachQuestsModule`, `AthleteQuestsModule`
  - Coach APIs: list/create/update/detail, publish/close/cancel, participant list/create/activate/cancel.
  - Athlete APIs: `GET /athlete/quests`, `GET /athlete/quests/:questId`, `POST /athlete/quests/:questId/terms`, `POST /athlete/quests/:questId/checkout`
  - Connects [[Public Quest]], [[Private Quest]], [[Quest Participants]], [[Payment Activation]].

- [[Sessions]]: `CoachSessionsModule`, `AthleteSessionsModule`
  - Coach private session APIs: list/create/detail/status update.
  - Coach quest session APIs: list/create/detail/status update/attendance.
  - Athlete APIs: `GET /athlete/sessions`, `GET /athlete/sessions/:id`
  - Connects [[Attendance]], [[Calendar]], [[Coach-athlete Relationship]].

- [[Attendance]]: `AttendanceModule`
  - API: `POST /sessions/:sessionId/attendance`, `GET /sessions/:sessionId/attendance`, `GET /coach/attendance`
  - Connects [[Training Session]], [[Attendance Record]], [[Quest Session Attendance]].

- [[Calendar]]: `CalendarModule`
  - API: `GET /coach/calendar`, `GET /athlete/calendar`
  - Connects [[Calendar Event]], [[Quest Sessions]], [[Sessions]], [[Attendance]].

- [[Simple Payments]]: `PaymentsModule`
  - API: `POST /coach/payments`, `GET /coach/payments`, `GET /athlete/payments`, `GET /payments/:id`, `POST /athlete/payments/:id/placeholder-result`, `PATCH /coach/payments/:id/status`
  - Connects [[Athlete Payments]], [[Coach Payments]], [[Payment Activation]], [[Quest Enrollment]].

- [[Follow System]]: `FollowsModule`
  - API: request/accept/reject/delete follows, plus following/followers/follows lists.
  - Connects [[Coach Profile]], [[Athlete Profile]], and future [[Messaging]] consent boundaries.

- [[Profiles]]: `ProfilesModule`
  - API: profile visibility, user preview, coach/athlete own profile get/update, public coach profile.
  - Connects [[Profile Privacy]], [[Avatar Navigation]].

- [[Sport Disciplines]]: `SportDisciplinesModule`
  - API: `GET /sport-disciplines`
  - Connects [[Coach Verification]], [[Quest System]], [[Sessions]].

- [[Renewal Alerts]]: `CoachRenewalAlertsModule`
  - API: `GET /coach/renewal-alerts`
  - Connects [[Renewal Alerts]], [[Coach Dashboard]], [[Coach Athletes]].

- [[Health]]: `HealthController`
  - API: `GET /health`

## Backend Rule Signals

- Approved coach verification is checked in several coach operation services before sensitive coach actions.
- Athlete APIs assert athlete role for athlete-only operations.
- Payment detail access is scoped to the owning coach or matching athlete identity.
- Quest participant eligibility uses participant status plus payment status in calendar/attendance-related paths.
- Review files indicate payment/quest enrollment alignment work around terms acceptance, checkout, placeholder payment result, and paid participant activation.

## Needs Review

- Messaging backend modules are not present in the inspected API source, although messaging remains in MVP taskline scope.
- API route contracts were mapped from controllers, not by running the server.
- Some review files show pending checklist items; treat reviewed behavior as implementation evidence, not final acceptance, until those checklists are closed.
