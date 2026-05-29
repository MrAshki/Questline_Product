---
type: map
project: QuestLine
status: mapped
updated: 2026-05-28
sources: read-only Questline_Product inspection
---

# Project Graph Map

## Purpose

This is the top-level Obsidian graph map for QuestLine. It connects the implementation maps, MVP taskline, business rules, architecture notes, reviews, and decision tracking without changing the source project.

## Source References Inspected

- `Questline_information/README.md`
- `Questline_information/CODEX_UX_SUMMARY.md`
- `Questline_information/CODEX_UI_SUMMARY.md`
- `Questline_information/QuestLine MVP Master Taskline V2-part1.docx`
- `Questline_information/QuestLine MVP Master Taskline V2-part2.docx`
- `Questline_information/QuestLine-MVP-UI_UX Page Specs.docx`
- `Review/*.md`
- `apps/api/src`
- `apps/api/prisma/schema.prisma`
- `apps/web/app`

## Core Maps

- [[Backend Modules Map]]
- [[Frontend Routes Map]]
- [[Prisma Data Model Map]]
- [[MVP Status Map]]

## Product Areas

- [[Auth]] connects to [[Register]], [[Login]], [[Role Selection]], [[Coach Verification]], [[Athlete Dashboard]], and [[Coach Dashboard]].
- [[Coach Verification]] connects to [[Admin Review]], [[Coach Dashboard]], [[Coach Athletes]], [[Quest System]], [[Sessions]], [[Attendance]], and [[Athlete Payments]].
- [[Admin User Management]] connects [[Admin Review]], [[Admin Settings]], [[Role Access Review]], [[Admin Reports]], [[Audit Logs]], and [[Coach Verification]].
- [[Admin Review]] connects [[Coach Verification]], [[Coach Verification Documents]], [[Sport Disciplines]], [[Audit Logs]], and [[Admin User Management]].
- [[Sport Disciplines]] connects [[Coach Verification]], [[Coach Verification Documents]], [[Quest System]], [[Sessions]], and [[Coach Profile]].
- [[Role Access Review]] connects [[Auth]], [[Role Selection]], [[Admin User Management]], [[Coach Dashboard]], and [[Athlete Dashboard]].
- [[Coach-athlete Relationship]] connects [[Coach Athletes]], [[Athlete Invites]], [[Relationship Setup]], [[Sessions]], [[Attendance]], [[Payment Activation]], and [[Renewal Alerts]].
- [[Quest System]] connects [[Quest Creation]], [[Quest Enrollment]], [[Public Quest]], [[Private Quest]], [[Quest Sessions]], [[Quest Participants]], [[Attendance]], [[Calendar]], and [[Athlete Payments]].
- [[Payments]] connects backend `PaymentsModule`, coach/athlete payment surfaces, [[Payment Activation]], [[Quest Enrollment]], and renewal-related payment context.
- [[Profiles]] connects [[Coach Profile]], [[Athlete Profile]], [[Profile Privacy]], [[Follow System]], and [[Avatar Navigation]].
- [[Coach Profile]] connects [[Coach Verification]], [[Sport Disciplines]], [[Coach Dashboard]], [[Follow System]], and [[Avatar Navigation]].
- [[Athlete Profile]] connects [[Coach-athlete Relationship]], [[Profile Privacy]], [[Athlete Dashboard]], and [[Avatar Navigation]].
- [[Follow System]] connects [[Profiles]], [[Profile Privacy]], [[Messaging Architecture]], and [[Avatar Navigation]] while remaining social-adjacent.
- [[Coach Follow Requests]] connects [[Follow System]], [[Profiles]], [[Profile Privacy]], [[Coach Profile]], and [[Athlete Profile]] as a coach-side pending-request review surface.
- [[Messaging Architecture]] is in MVP scope, but implementation status is marked [[Needs Review]].
- [[PWA Readiness]] is in MVP scope and remains a later taskline phase.
- [[Out Of MVP]] connects [[Future Enum Placeholders]] and future-only scope guardrails.

## Indexes

- [[Business Rules Index]]
- [[MVP Taskline Index]]
- [[Architecture Index]]
- [[Review Index]]
- [[Decision Index]]

## Needs Review

- Frontend route inspection was later completed in [[Frontend Routes Map]] using `apps/web/app` and `apps/web/components`.
- Some docs disagree on coach dashboard gating: one UX source says dashboard stays locked until admin approval, while the V2 taskline says dashboard is visible and sensitive actions are gated. Treat this as [[Needs Review]] before turning it into a permanent rule.
- The Prisma schema includes future-looking enum values such as `GUILD_QUEST`, `CLUB_EVENT`, and roles beyond the MVP self-service roles. Treat these through [[Future Enum Placeholders]] and [[Out Of MVP]] unless explicitly re-scoped.
- [[Admin Reports]] and full audit-log browsing remain Needs Review.
