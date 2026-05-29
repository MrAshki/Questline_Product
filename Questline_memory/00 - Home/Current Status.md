---
type: status
project: QuestLine
status: active
updated: 2026-05-29
---

# Current Status

## Current Repo

C:\Users\ashkriz\Desktop\QL\Questline_Product

## Obsidian Vault

C:\Users\ashkriz\Desktop\QL\Questline-obsidian

## Completed Obsidian Setup

- Initial folder structure created.
- [[Project Graph Map]] created.
- [[Backend Modules Map]] created.
- [[Frontend Routes Map]] corrected to use `apps/web/app`.
- [[Prisma Data Model Map]] created.
- [[MVP Status Map]] created.
- [[Business Rules Index]] created.
- First five business rule pages created.
- First ADR decision pages created.
- [[ADR-Coach-Dashboard-Gating]] accepted.
- [[ADR-Payments-Backend-Status]] accepted.
- [[Payments MVP Status]] created.
- [[Payment Frontend Route Plan]] created.
- Source-backed concept pages hydrated for [[Calendar]], [[Payments]], [[Quest System]], [[Attendance]], [[Coach Dashboard]], and [[Athlete Dashboard]].
- [[Admin User Management]] hydrated around admin coach verification review and broader admin gaps.
- Batch 1 memory hydration completed for [[Auth]], [[Role Selection]], [[Coach Verification]], [[Coach-athlete Relationship]], [[Sessions]], [[Messaging Architecture]], and [[Out Of MVP]].
- Empty root-level graph nodes hydrated for [[Register]], [[Login]], [[Quest Creation]], [[Quest Enrollment]], `PaymentsModule`, [[Role Access Review]], [[Future Enum Placeholders]], Group Quest, [[Needs Review]], [[Next Task]], and [[Avatar Navigation]].
- Batch 2 profile/relationship memory hydration completed for [[Profiles]], [[Coach Profile]], [[Athlete Profile]], [[Profile Privacy]], [[Follow System]], [[Athlete Invites]], [[Relationship Setup]], [[Coach Athletes]], and [[Avatar Navigation]].
- Ghost-node cleanup added canonical memory pages for [[Admin Settings]] and [[Coach Follow Requests]] inside `Questline_memory`; root ghost files outside the vault were not modified.
- Batch 3 admin/verification/system memory hydration completed for [[Admin Review]], [[Sport Disciplines]], [[Coach Verification Documents]], [[Audit Logs]], [[Admin Reports]], [[Role Access Review]], and [[Future Enum Placeholders]].

## Created Business Rule Pages

- [[BR-Payment-Activation]] - mapped
- [[BR-Attendance-Paid-Only]] - mapped
- [[BR-Coach-Dashboard-Gating]] - mapped
- [[BR-Quest-Public-Private]] - mapped
- [[BR-Quest-Publish-Gate]] - mapped

## Current Decisions

- [[ADR-Coach-Dashboard-Gating]] - accepted
- [[ADR-Payments-Backend-Status]] - accepted
- [[ADR-Frontend-Missing-Routes]] - proposed

## Current Needs Review

- Payment UI routes missing/incomplete.
- Payment status/result frontend surfaces need final implementation.
- Athlete checkout surface needs final route/UX confirmation.
- [[Quest Enrollment]] remains partial until athlete checkout/payment frontend routes are completed.
- Messaging backend/UI incomplete.
- [[Messaging Architecture]] remains Needs Review until backend model, permission rules, and coach/athlete routes are source-backed.
- Athlete dashboard live data vs placeholder summary cards needs review.
- Private training-session calendar/payment rules need review.
- [[Coach-athlete Relationship]] setup persistence and activation details need review.
- [[Relationship Setup]] remains partial because submitted setup data is returned with `persisted: false`.
- [[Profile Privacy]] remains partial for accepted-follow visibility expansion, block/report behavior, and messaging consent boundaries.
- [[Follow System]] remains social-adjacent only and must not be treated as public feed or automatic chat permission.
- [[Coach Follow Requests]] remains partial for block/report/moderation and messaging-consent implications.
- [[Avatar Navigation]] rollout remains partial across cards, participants, calendar, and future messaging surfaces.
- [[Admin Settings]], broader admin user management, reports, audit-log UI, moderation scope, and admin navigation remain Needs Review.
- [[Admin Reports]] remains Needs Review because no complete reports route/API was found.
- [[Audit Logs]] remains partial because audit creation is source-backed for coach verification review, but browsing UI/API and retention policy are not mapped.
- [[Coach Verification Documents]] storage access, retention, deletion, privacy, and additional audit behavior remain Needs Review.
- [[Sport Disciplines]] seed/admin ownership and inactive-discipline behavior remain Needs Review.
- [[Role Access Review]] remains partial until the route-by-route access matrix is verified before release.
- Future enum placeholders like `GUILD_QUEST` and `CLUB_EVENT`, plus [[Out Of MVP]] concepts, must remain out of MVP unless explicitly re-scoped.

## Next Recommended Step

Implement or map MVP payment frontend routes/surfaces, then hydrate [[Payment Activation]] and placeholder payment result memory nodes.

## Notes

This Obsidian vault is only for documentation, maps, decisions, reviews, prompts, and product knowledge.

The main project source code must not be modified from here.
