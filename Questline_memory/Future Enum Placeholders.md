---
type: concept
project: QuestLine
area: scope
status: future
updated: 2026-05-29
---

# Future Enum Placeholders

## Purpose

Future Enum Placeholders keeps future-looking schema values visible without promoting them into QuestLine MVP scope.

## Source-Backed Summary

- The Prisma data model map notes `CalendarEventSourceType` values such as `GUILD_QUEST` and `CLUB_EVENT`.
- The map also flags user roles beyond the self-selectable MVP roles for review.
- The presence of these enum values does not make Guild/Anjoman, club events, marketplace, wallet, or public social features MVP work.
- These placeholders should be treated as future or Needs Review until explicitly re-scoped.
- MVP behavior should stay focused on approved current concepts such as auth, role selection, coach verification, admin review, coach-athlete relationships, sessions, attendance, simple payments, basic messaging, dashboards, and PWA-ready web app.

## Related Product Memory

- [[Out Of MVP]]
- [[Role Access Review]]
- [[Needs Review]]

## Needs Review

- Confirm which future enum values should remain in schema as placeholders and which should be removed or hidden from MVP behavior.
- Confirm that future placeholder roles and calendar source types do not leak into MVP navigation, UI copy, or active business rules.
