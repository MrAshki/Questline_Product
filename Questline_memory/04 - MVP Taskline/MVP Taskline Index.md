---
type: index
project: QuestLine
area: mvp-taskline
status: mapped
updated: 2026-05-28
---

# MVP Taskline Index

## Purpose

Provide an Obsidian entry point for the QuestLine MVP Master Taskline V2 without rewriting the product book.

## Source References Inspected

- `Questline_information/QuestLine MVP Master Taskline V2-part1.docx`
- `Questline_information/QuestLine MVP Master Taskline V2-part2.docx`
- Review files for task IDs MVP-14.02, MVP-14.02A, MVP-16.01, MVP-16.02, MVP-16.03, MVP-16.04, MVP-17.02.

## Phase Map

- Phase 0: MVP scope and boundaries.
- Phase 1: monorepo setup, backend API foundation, frontend mobile foundation, shared types/constants.
- Phase 2: design tokens and core UI components.
- Phase 3: Prisma data model, base seed data.
- Phase 4: [[Auth]], [[Role Selection]], mobile verification placeholder, auth frontend, auth guards.
- Phase 5: [[Coach Verification]] and [[Admin Review]].
- Phase 6: [[Coach-athlete Relationship]], [[Athlete Invites]], [[Relationship Setup]].
- Phase 7: coach athlete management.
- Phase 8: [[Quest System]], public/private quests, publish gate, and coach quest workspace.
- Phase 9: [[Calendar]] and quest/session visibility.
- Phase 14: [[Payments]], athlete payment UI, coach payment UI, and renewal alerts.
- Phase 15: [[Messaging Architecture]].
- Phase 16: [[Coach Dashboard]], coach operations, [[Athlete Dashboard]], and navigation restructure.
- Phase 17: [[Profiles]], [[Coach Profile]], [[Athlete Profile]], [[Avatar Navigation]].
- Phase 18: admin foundation, reports, moderation, audit UI.
- Phase 19: privacy, role access, locked state, and Persian text reviews.
- Phase 20: PWA readiness, manifest, app icons, mobile UX, offline/network placeholders.
- Phase 21: typecheck/build gates and manual test scripts.
- Phase 22: production env, database deploy, web deploy, API deploy, domain/SSL/monitoring.
- Phase 23: pilot data, feedback forms, success metrics, issue triage.
- Phase 24: Android/API contract readiness.
- Phase 25: post-MVP decision gates.

## Review-Linked Task IDs

- `MVP-14.02 Simple Payments Backend`
- `MVP-14.02A Payment Quest Enrollment Alignment`
- `MVP-16.01 Coach Today Page`
- `MVP-16.02 Coach Operations Dashboard`
- `MVP-16.03 Athlete Dashboard Polish`
- `MVP-16.04 Navigation Restructure`
- `MVP-17.02 Athlete Profile Hub MVP Tabs`

## Needs Review

- Payment backend status is inconsistent between taskline labels and source/review evidence.
- Dashboard/profile/navigation status is inconsistent between taskline labels and review evidence.
- The taskline references future Android readiness, but native Android is out of current MVP implementation scope.
