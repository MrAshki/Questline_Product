---
type: index
project: QuestLine
area: decisions
status: mapped
updated: 2026-05-28
---

# Decision Index

## Purpose

Index product and architecture decisions that are explicitly documented or clearly represented in inspected source/review material. Unclear items are marked Needs Review.

## ADRs

- [[ADR-Coach-Dashboard-Gating]] - status: accepted
- [[ADR-Payments-Backend-Status]] - status: accepted
- [[ADR-Frontend-Missing-Routes]] - status: proposed

## Documented Decisions

- [[MVP Scope]]: QuestLine MVP includes auth, role selection, coach verification, admin review, coach-athlete relationships, athlete management, sessions, attendance, simple payments, basic messaging, coach dashboard, athlete dashboard, and PWA-ready web app.
- [[Out Of MVP]]: QP, Wallet, Cash-out, Marketplace, Guild/Anjoman, Group Quest, Guild Bank, Event Vault, ML, Wearables, native Android, native iOS, and public social feed are out of MVP.
- [[Persian First UI]]: UI is Persian-first, RTL-ready, mobile-first, premium, clean, operational, and trustworthy.
- [[Operations Before Decoration]]: Product UX prioritizes current status, next action, locked reason, and user task.
- [[Simple Payments]]: backend foundation is present/source-backed; frontend/product completion remains incomplete.
- [[Coach Dashboard Gating]]: dashboard is visible before approval; sensitive operational actions are gated behind verification CTA.
- [[Public Quest]] and [[Private Quest]]: Quest system distinguishes public and private quest flows.
- [[Quest Draft Publish Gate]]: Planned sessions must be created before quest publish, per taskline.
- [[Follow Is Not Chat Permission]]: Messaging should remain consent-based; follow does not imply chat permission.
- [[AuthShell]]: Auth pages use a separate auth layout without app navigation.

## Implementation Decisions Observed

- [[NestJS Modules]] are organized around domain features: auth, verification, admin review, athletes, quests, sessions, attendance, calendar, payments, follows, profiles, sport disciplines.
- [[Prisma Data Model]] models relationship, quest, attendance, calendar, payment, verification, and profile domains separately.
- [[Payment Activation]] review work syncs payment status with quest participant state.
- [[Calendar]] and attendance eligibility use active participants with paid/waived payment status in review/source evidence.
- [[Frontend Routes Map]] uses the actual `apps/web/app` route source.

## Needs Review

- [[ADR-Frontend-Missing-Routes]]: confirm payment and messaging frontend route plans.
- [[Payments MVP Status]]: frontend payment routes/surfaces and taskline/UI status remain incomplete.
- [[Messaging Architecture]]: no inspected Prisma/API implementation yet; taskline keeps it in MVP scope.
- [[Future Enum Placeholders]]: confirm future-looking schema values such as `GUILD_QUEST`, `CLUB_EVENT`, and non-MVP roles remain out of MVP unless explicitly re-scoped.

## Related Maps And Indexes

- [[Current Status]]
- [[Project Graph Map]]
- [[Backend Modules Map]]
- [[Frontend Routes Map]]
- [[Prisma Data Model Map]]
- [[MVP Status Map]]
- [[Business Rules Index]]
- [[Review Index]]
