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

- Phase 0: [[MVP Scope]] and boundaries.
- Phase 1: [[Monorepo Setup]], [[Backend API Foundation]], [[Frontend Mobile Foundation]], shared types/constants.
- Phase 2: [[Design Tokens]] and [[Core UI Components]].
- Phase 3: [[Prisma Data Model]], base seed data.
- Phase 4: [[Auth]], [[Role Selection]], mobile verification placeholder, auth frontend, auth guards.
- Phase 5: [[Coach Verification]] and [[Admin Review]].
- Phase 6: [[Coach-athlete Relationship]], [[Athlete Invites]], [[Relationship Setup]].
- Phase 7: [[Athlete Management]].
- Phase 8: [[Quest System]], [[Public Quest]], [[Private Quest]], [[Quest Draft Publish Gate]], [[Coach Quest Workspace]].
- Phase 9: [[Calendar]] and quest/session visibility.
- Phase 14: [[Simple Payments]], [[Athlete Payments]], [[Coach Payments]], [[Renewal Alerts]].
- Phase 15: [[Messaging]].
- Phase 16: [[Coach Today]], [[Coach Operations Dashboard]], [[Athlete Dashboard]], [[Navigation Restructure]].
- Phase 17: [[Profile Hub]], [[Coach Profile]], [[Athlete Profile]], [[Avatar Navigation]].
- Phase 18: [[Admin Foundation]], reports, moderation, audit UI.
- Phase 19: privacy, role access, locked state, and Persian text reviews.
- Phase 20: [[PWA Readiness]], manifest, app icons, mobile UX, offline/network placeholders.
- Phase 21: typecheck/build gates and manual test scripts.
- Phase 22: production env, database deploy, web deploy, API deploy, domain/SSL/monitoring.
- Phase 23: pilot data, feedback forms, success metrics, issue triage.
- Phase 24: Android/API contract readiness.
- Phase 25: post-MVP decision gates.

## Review-Linked Task IDs

- [[MVP-14.02 Simple Payments Backend]]
- [[MVP-14.02A Payment Quest Enrollment Alignment]]
- [[MVP-16.01 Coach Today Page]]
- [[MVP-16.02 Coach Operations Dashboard]]
- [[MVP-16.03 Athlete Dashboard Polish]]
- [[MVP-16.04 Navigation Restructure]]
- [[MVP-17.02 Athlete Profile Hub MVP Tabs]]

## Needs Review

- Payment backend status is inconsistent between taskline labels and source/review evidence.
- Dashboard/profile/navigation status is inconsistent between taskline labels and review evidence.
- The taskline references future Android readiness, but native Android is out of current MVP implementation scope.
