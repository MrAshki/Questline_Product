---
type: business-rule
project: QuestLine
status: mapped
updated: 2026-05-28
---

# BR — Quest Publish Gate

## Purpose

Define when a coach quest is ready to be published.

## Rule Summary

A coach quest should not be publishable until required setup is complete. Source-backed setup requirements include required quest content, valid dates, valid payment fields, public capacity, and planned session creation.

## Source Evidence

- `apps/api/src/coach-quests/coach-quests.service.ts` publishes draft quests only after `assertPublishable` and session-plan checks pass.
- `apps/api/src/coach-quests/coach-quests.service.ts` requires all planned sessions to be created before publishing.
- `apps/api/src/coach-quests/coach-quests.service.ts` validates title, summary or description, date range, public capacity, currency code, and non-negative price amount.
- `apps/api/prisma/schema.prisma` stores `CoachQuest.status`, `plannedSessionCount`, price fields, capacity, and related quest sessions.
- MVP taskline documentation describes the publish gate around planned session count and session creation.

## Product Rule

A quest can move from draft to published only when required setup is complete. The planned session count must be satisfied by created quest sessions before publishing.

Required publish fields include source-backed quest content, valid date range, public capacity when applicable, valid currency code, and valid price amount.

## Frontend Impact

Quest setup UI should show incomplete setup before publish and guide coaches to create the required planned sessions. Publish controls should reflect the backend readiness state and avoid implying that an incomplete quest can be published.

## Backend Impact

Backend publish actions must remain the source of truth for publish readiness. They should reject incomplete draft quests even if the frontend displays a publish action.

## Data Model Impact

Relevant data model fields include `CoachQuest.status`, `CoachQuest.plannedSessionCount`, `CoachQuest.capacity`, `CoachQuest.priceAmount`, `CoachQuest.currencyCode`, and `QuestSession` records linked to the quest.

## Related

- [[Quest System]]
- [[Coach Dashboard]]
- [[Calendar]]
- [[BR-Quest-Public-Private]]

## Needs Review

- Confirm final frontend copy and visual state for incomplete publish setup.
- Confirm whether private and public quests need different visible setup checklists beyond the source-backed capacity/contact differences.
- Review future enum placeholders such as `GUILD_QUEST` or `CLUB_EVENT` as out-of-MVP placeholders, not MVP publish targets.
