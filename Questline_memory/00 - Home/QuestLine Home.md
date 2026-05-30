---
type: home
project: QuestLine
status: active
updated: 2026-05-29
---

# QuestLine Home

## Core Navigation

- [[Current Status]]
- [[Project Graph Map]]
- [[Decision Index]]
- [[Business Rules Index]]
- [[MVP Taskline Index]]
- [[Architecture Index]]
- [[Review Index]]

## Key Decisions

- [[ADR-Coach-Dashboard-Gating]]
- [[ADR-Payments-Backend-Status]]
- [[ADR-Frontend-Missing-Routes]]

## Business Rules

- [[BR-Coach-Dashboard-Gating]]
- [[BR-Payment-Activation]]
- [[BR-Attendance-Paid-Only]]
- [[BR-Quest-Public-Private]]
- [[BR-Quest-Publish-Gate]]

## Product Areas

- [[Admin User Management]]
- [[Admin Settings]]
- [[Auth]]
- [[Role Selection]]
- [[Calendar]]
- [[Payments]]
- [[Quest System]]
- [[Attendance]]
- [[Coach Dashboard]]
- [[Athlete Dashboard]]
- [[Coach Verification]]
- [[Coach-athlete Relationship]]
- [[Sessions]]
- [[Profiles]]

## Core MVP Flow

- [[Auth]]
- [[Register]]
- [[Login]]
- [[Role Selection]]
- [[Coach Verification]]
- [[Coach-athlete Relationship]]
- [[Quest Creation]]
- [[Quest Enrollment]]
- [[Sessions]]
- [[Messaging Architecture]]
- [[Out Of MVP]]

## Profiles / Relationships

- [[Profiles]]
- [[Coach Profile]]
- [[Athlete Profile]]
- [[Profile Privacy]]
- [[Follow System]]
- [[Coach Follow Requests]]
- [[Athlete Invites]]
- [[Relationship Setup]]
- [[Coach Athletes]]
- [[Avatar Navigation]]

## Admin / Verification / System

- [[Admin Review]]
- [[Sport Disciplines]]
- [[Coach Verification Documents]]
- [[Audit Logs]]
- [[Admin Reports]]
- [[Role Access Review]]
- [[Future Enum Placeholders]]

## Review And Scope Guardrails

- [[Needs Review]]
- [[Next Task]]
- [[Role Access Review]]
- [[Future Enum Placeholders]]
- [[Avatar Navigation]]

## Hydrated Concept Pages

- [[Admin User Management]] - admin coach verification review and broader admin gaps
- [[Admin Settings]] - guarded admin settings route that remains partial
- [[Auth]] - login, registration, sessions, refresh/logout, and current-user identity
- [[Register]] - tokenless account creation route that returns users to login
- [[Login]] - session creation and role-based routing
- [[Role Selection]] - post-auth coach or athlete assignment and routing
- [[Calendar]] - coach/athlete calendar, quest sessions, visibility, attendance summaries
- [[Payments]] - split backend/frontend MVP status
- [[Quest System]] - public/private quests, publish gate, participants, sessions, payment activation
- [[Quest Creation]] - coach quest draft creation, visibility, publish gate, and session planning
- [[Quest Enrollment]] - athlete visibility, terms acceptance, checkout, and activation flow
- [[Attendance]] - active paid/waived quest participant attendance gating
- [[Coach Dashboard]] - visible before approval, sensitive actions gated
- [[Athlete Dashboard]] - athlete home status, quests, calendar, payment/message gaps
- [[Coach Verification]] - coach submission, admin review, discipline decisions, and sensitive action gating
- [[Admin Review]] - admin coach verification queue, detail review, discipline decisions, and audit write path
- [[Sport Disciplines]] - active catalog and approved-discipline gates for verification, quests, athletes, and sessions
- [[Coach Verification Documents]] - identity and credential document metadata for coach verification review
- [[Audit Logs]] - partial backend audit model and coach verification review write path
- [[Admin Reports]] - Needs Review reporting node with no complete source-backed route/API yet
- [[Coach-athlete Relationship]] - invites, setup, sessions, renewals, payments, and access
- [[Profiles]] - parent profile surface for coach/athlete profiles, privacy, follows, and avatars
- [[Coach Profile]] - coach trust/professional profile surface
- [[Athlete Profile]] - athlete owner and coach-preview profile surface
- [[Profile Privacy]] - public/private visibility and limited preview boundaries
- [[Follow System]] - social-adjacent follow request behavior without public feed scope
- [[Coach Follow Requests]] - coach review surface for pending athlete follow requests
- [[Athlete Invites]] - athlete response flow for coach invitations
- [[Relationship Setup]] - pending athlete setup flow before relationship activation
- [[Coach Athletes]] - coach-side athlete relationship management surface
- [[Sessions]] - coach sessions, athlete sessions, quest sessions, calendar linkage, and attendance gating
- [[Messaging Architecture]] - MVP-scoped messaging architecture that remains Needs Review
- [[Out Of MVP]] - central scope guardrail for future concepts
- [[Future Enum Placeholders]] - future enum values kept out of MVP scope
- [[Avatar Navigation]] - profile-avatar navigation behavior and rollout gaps

## Current Work

- [[Current Status]]
- [[Next Task]]
- [[Latest Review]]

## Utilities / Templates

- [[Templates Index]]
