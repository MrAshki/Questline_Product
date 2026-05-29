---
type: map
project: QuestLine
area: data-model
status: mapped
updated: 2026-05-28
---

# Prisma Data Model Map

## Purpose

Map the Prisma schema into QuestLine domain concepts and Obsidian graph links.

## Source References Inspected

- `apps/api/prisma/schema.prisma`
- API service/controller searches for usage signals
- Review notes for payment and quest-enrollment alignment

## Core Identity Models

- [[User]]
  - Role: `ATHLETE`, `COACH`, `CLUB_ADMIN`, `PARENT`, `SUPER_ADMIN`, `MODERATOR`
  - Status: `PENDING_ROLE_SELECTION`, `ACTIVE`, `SUSPENDED`, `DEACTIVATED`, `DELETED`
  - Connects [[Auth]], [[Role Selection]], [[Coach Profile]], [[Athlete Profile]], [[Payments]], [[Calendar]], [[Follow System]].

- [[User Session]] and [[Refresh Token]]
  - Connect [[Auth]], refresh-token flow, and active/revoked/expired session tracking.

## Profile And Verification Models

- [[Coach Profile]]
  - Owns [[Coach Verification]], [[Coach Sport Discipline Approval]], [[Coach Athletes]], [[Quest System]], [[Sessions]], [[Attendance]], [[Payments]], [[Calendar]].

- [[Athlete Profile]]
  - Owns athlete-side [[Coach-athlete Relationship]], [[Quest Participants]], [[Sessions]], [[Attendance]], [[Payments]], [[Calendar]].

- [[Coach Verification]]
  - Status: `DRAFT`, `PENDING_REVIEW`, `NEEDS_MORE_INFO`, `APPROVED`, `REJECTED`, `SUSPENDED`
  - Connects [[Coach Verification Document]] and [[Admin Review]].

- [[Coach Verification Document]]
  - Types: `NATIONAL_ID`, `SPORT_CERTIFICATE`, `CREDENTIAL`, `BANK_INFO`, `OTHER`

- [[Coach Sport Discipline Approval]]
  - One approval per coach profile and sport discipline.
  - Connects [[Sport Disciplines]], [[Coach Verification]], [[Quest System]], [[Sessions]].

- [[Sport Discipline]]
  - Active discipline catalog used by coach approvals, athlete relationships, quests, and sessions.

## Relationship Models

- [[Coach-athlete Relationship]]: `CoachAthleteConnection`
  - Status: `DRAFT`, `INVITED`, `PENDING_ACCEPTANCE`, `PENDING_SETUP`, `ACTIVE`, `PAUSED`, `ENDED`, `REJECTED`, `CANCELLED`
  - Renewal status: `ACTIVE`, `NEAR_END`, `RENEWAL_REQUIRED`, `ENDED`
  - Access status: `ACTIVE`, `LIMITED`, `ENDED`
  - Connects [[Athlete Invites]], [[Relationship Setup]], [[Sessions]], [[Attendance]], [[Payments]], [[Renewal Alerts]].

- [[Follow System]]: `Follow`
  - Status: `PENDING`, `ACCEPTED`, `REJECTED`, `BLOCKED`, `CANCELLED`
  - Connects [[Coach Profile]], [[Athlete Profile]], and future [[Messaging]] consent boundaries.

## Quest And Session Models

- [[Coach Quest]]
  - Visibility: `PUBLIC`, `PRIVATE`
  - Status: `DRAFT`, `PUBLISHED`, `ACTIVE`, `COMPLETED`, `CLOSED`, `CANCELLED`
  - Has planned session count, optional capacity, optional price, currency, and participant list.

- [[Quest Participant]]
  - Source: `PUBLIC_REGISTRATION`, `PRIVATE_INVITE`, `COACH_ADDED`
  - Status: `INVITED`, `PENDING_PAYMENT`, `ACTIVE`, `PAUSED`, `COMPLETED`, `CANCELLED`, `REJECTED`
  - Payment status: `PENDING`, `PAID`, `WAIVED`, `CANCELLED`
  - Connects [[Quest Enrollment]], [[Payment Activation]], [[Attendance]].

- [[Quest Session]]
  - Status: `SCHEDULED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`
  - Links to [[Calendar Event]] and [[Quest Session Attendance]].

- [[Training Session]]
  - Status: `SCHEDULED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`, `NO_SHOW`
  - Links a coach, relationship, optional quest, athlete identity, sport discipline, and [[Attendance Record]].

## Attendance Models

- [[Attendance Record]]
  - Session-based attendance for private/training sessions.
  - Unique by `sessionId` and `athleteProfileId`.

- [[Quest Session Attendance]]
  - Quest-session attendance for participants.
  - Unique by `questSessionId` and `questParticipantId`.
  - Verification status: `PENDING`, `VERIFIED`, `DISPUTED`, `REJECTED`, `ADMIN_REVIEW`.

- Attendance status values: `PRESENT`, `ABSENT`, `LATE`, `CANCELLED`, `EXCUSED`.

## Payment Models

- [[Payment]]
  - Status: `PENDING`, `PAID`, `FAILED`, `CANCELLED`, `REFUNDED`, `OVERDUE`
  - Links to [[Coach Profile]], optional [[Athlete Profile]], optional [[Coach-athlete Relationship]], optional [[Coach Quest]], and optional [[Quest Participant]].
  - Amount is decimal and review notes expect it to be returned as string.

## Calendar And Audit Models

- [[Calendar Event]]
  - Source type: `QUEST_SESSION`, `COACH_PRIVATE_SESSION`, `GUILD_QUEST`, `CLUB_EVENT`, `REMINDER`
  - Status: `SCHEDULED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`
  - Access scope: `OWNER_PRIVATE`, `PARTICIPANTS`, `PUBLIC`

- [[Audit Log]]
  - Stores actor, action, target, metadata, and timestamp.
  - Connects [[Admin Review]] and sensitive operation tracking.

## Needs Review

- `UserRole` contains roles outside the MVP role list. Confirm if `CLUB_ADMIN`, `PARENT`, and `MODERATOR` are future placeholders.
- `CalendarEventSourceType` includes `GUILD_QUEST` and `CLUB_EVENT`, while Guild/Anjoman and related features are out of MVP. Confirm placeholder status.
- Messaging models are not present in the inspected schema, although messaging remains in the MVP taskline.
