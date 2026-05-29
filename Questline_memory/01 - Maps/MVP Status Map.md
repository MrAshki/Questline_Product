---
type: map
project: QuestLine
area: mvp-status
status: mapped
updated: 2026-05-28
---

# MVP Status Map

## Purpose

Summarize MVP progress using the V2 taskline, UI/UX specs, review files, API modules, and Prisma schema. This is a documentation map, not a release certification.

## Source References Inspected

- `QuestLine MVP Master Taskline V2-part1.docx`
- `QuestLine MVP Master Taskline V2-part2.docx`
- `QuestLine-MVP-UI_UX Page Specs.docx`
- `CODEX_UX_SUMMARY.md`
- `CODEX_UI_SUMMARY.md`
- `Review/*.md`
- `apps/api/src`
- `apps/api/prisma/schema.prisma`
- [[Frontend Routes Map]]
- [[Backend Modules Map]]
- [[ADR-Payments-Backend-Status]]

## Done In Taskline / Observed In Source

- [[MVP Scope]] boundaries are documented.
- [[Monorepo Setup]], backend API foundation, frontend foundation, shared types/constants, design tokens, core UI components, and role shells are marked done in taskline.
- [[Auth]], [[Role Selection]], frontend auth pages, and auth guards are marked done and API routes are present.
- [[Coach Verification]] data model, backend, frontend, and [[Admin Review]] backend/frontend are marked done; API modules and Prisma models are present.
- [[Coach-athlete Relationship]], invite backend/frontend, athlete invite response, and athlete invite UI are marked done or partially integrated.
- [[Athlete Management]] backend/list/detail are marked done.
- [[Quest System]] core data model, public/private rule, draft/publish gate, backend APIs, creation frontend, and coach quest workspace are marked done in taskline; Prisma and API modules are present.
- [[Calendar]] foundation, coach calendar, athlete calendar, and quest visibility rules are present in taskline and API modules.
- [[Simple Payments]] backend foundation is present/source-backed: `Payment` schema/model, `PaymentsModule`, payment APIs, payment status handling, quest participant activation alignment, and placeholder payment result behavior.

## Partial / Needs Polish

- [[Mobile Verification Placeholder]] is explicitly placeholder/partial.
- [[Relationship Setup]] backend/frontend and relationship activation need final review against `QuestParticipant` flows.
- [[Quest Session Detail Modal Flow]] needs polish.
- [[Renewal Alerts]] and access gating exist, but taskline says they need sync with Quest and Calendar.
- [[Simple Payments]] frontend/product completion is incomplete: coach payment UI route, athlete payment UI route, payment status/result surfaces, and taskline/UI status need follow-up.
- [[Coach Today]], [[Coach Operations Dashboard]], [[Athlete Dashboard]], navigation restructure, and athlete profile polish have review artifacts; route inspection was later completed in [[Frontend Routes Map]] using `apps/web/app`.
- [[Messaging]] foundation is partial; full data model/backend/UI remain listed as remaining.

## Remaining In Taskline

- [[Coach Payments]] UI.
- [[Athlete Payments]] UI.
- Payment status/result frontend surfaces.
- [[Messaging]] data model, backend, coach UI, athlete UI, and consent flow.
- [[Coach Profile Hub]] MVP tabs.
- [[Athlete Profile Hub]] MVP tabs, beyond reviewed polish work.
- [[Public Profile Preview]] polish.
- [[Avatar Navigation]] rollout across cards, participants, calendar, and later messages.
- [[Admin User Management]], [[Admin Reports]], [[Audit Logs UI]], and profile safety review.
- [[Sensitive Data Leak Review]], [[Role Access Review]], [[Locked State Review]], and [[Persian Text Review]].
- [[PWA Manifest]], app icons/logo integration, mobile UX polish, and offline/network placeholders.
- Typecheck/build gates, manual test scripts, regression checklist, deploy plan, pilot setup, API contract review for Android, and post-MVP decision gates.

## Out Of MVP

- [[QP]]
- [[Wallet]]
- [[Cash-out]]
- [[Marketplace]]
- [[Guild / Anjoman]]
- [[Group Quest]]
- [[Guild Bank]]
- [[Event Vault]]
- [[ML]]
- [[Wearables]]
- [[Native Android]]
- [[Native iOS]]
- [[Public Social Feed]]

## Needs Review

- Payment UI routes remain Needs Review after route inspection in [[Frontend Routes Map]] using `apps/web/app`.
- Payment status/result frontend surfaces need final implementation.
- Taskline/UI payment status should be reconciled after frontend payment work is mapped.
- Messaging backend/UI remains incomplete.
- Confirm whether review checklist items are closed or still pending.
