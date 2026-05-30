---
type: task-queue
project: QuestLine
status: active
updated: 2026-05-31
---

# Next Task

## Purpose

Next Task is the lightweight operational queue for the QuestLine memory graph.

## Current Recommended Development Note

Athlete-side simple payment frontend is complete enough to merge on `feature/simple-payments-backend`. Next direction:

1. Merge this branch after memory/session cleanup.
2. Make fundamental project structure/product-flow adjustments.
3. Resume remaining MVP tasks after that.

Coach-side payment/subscription purchase and activation UI is deferred (see [[ADR-Payments-Backend-Status]] and [[Payments MVP Status]]) until subscription/fundamental updates are clarified.

## Recommended Memory Batches

- Hydrate payment activation and placeholder payment result nodes.
- Hydrate profile/social relationship nodes: [[Profiles]], [[Coach Profile]], [[Athlete Profile]], [[Profile Privacy]], [[Follow System]], and [[Avatar Navigation]].
- Expand admin/system review nodes: [[Role Access Review]], audit-log UI, moderation/safety review, and admin navigation.
- Revisit [[Messaging Architecture]] after backend routes, data model, and consent rules are decided.
- Keep [[Out Of MVP]] and [[Future Enum Placeholders]] future-only unless explicitly re-scoped. Group Quest stays future-only through the Out Of MVP guardrail.

## Related Product Memory

- [[Current Status]]
- [[Needs Review]]
- [[Payments]]
- [[Payment Frontend Route Plan]]
