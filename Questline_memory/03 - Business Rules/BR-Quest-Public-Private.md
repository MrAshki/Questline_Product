---
type: business-rule
project: QuestLine
status: mapped
updated: 2026-05-28
---

# BR — Quest Public Private

## Purpose

Define the MVP distinction between private coach quests and public coach quests.

## Rule Summary

A private quest is for exactly one athlete/contact. A public quest is a discoverable and registerable athlete flow. Future social, guild, group, or public-feed quest concepts are outside MVP unless explicitly marked as out of scope.

## Source Evidence

- `apps/api/prisma/schema.prisma` defines `CoachQuestVisibility` as `PUBLIC` or `PRIVATE` and stores quest participants separately.
- `apps/api/src/coach-quests/coach-quests.service.ts` requires an athlete phone/contact for private quests and sets private quest capacity to one.
- `apps/api/src/coach-quests/coach-quests.service.ts` creates private quest participants with a private invite source.
- `apps/api/src/athlete-quests/athlete-quests.service.ts` exposes public quests when they are published or active, and allows athlete registration for public quests.
- MVP documentation marks Guild/Anjoman, group quest, marketplace, and public social feed as out of MVP.

## Product Rule

A private coach quest is a one-athlete quest. It requires a target athlete/contact and must not behave like a public registration flow.

A public coach quest can be discovered by athletes and can accept athlete registration when the quest is in a visible published or active state and capacity rules allow it.

Future social or guild quest types must not be treated as MVP public/private quest rules.

## Frontend Impact

Quest creation UI should clearly separate private single-athlete setup from public registration setup. Athlete quest discovery should only expose public quests that are in visible states.

## Backend Impact

Backend quest creation, publication, registration, and capacity checks must preserve the difference between private invited participants and public registration participants.

## Data Model Impact

Relevant data model fields include `CoachQuest.visibility`, `CoachQuest.capacity`, `CoachQuest.status`, and `QuestParticipant.source`.

## Related

- [[Quest System]]
- [[Coach Dashboard]]
- [[Athlete Dashboard]]
- [[Profiles]]
- [[BR-Quest-Publish-Gate]]

## Needs Review

- Confirm the final frontend discovery surface for public quests.
- Confirm the exact invite path for private quests when the athlete/contact does not yet have an account.
- Future enum or product placeholders such as guild quests must remain outside MVP unless explicitly re-scoped.
