---
type: concept
project: QuestLine
status: needs-review
updated: 2026-05-29
---

# Admin Reports

## Purpose

Admin Reports is the placeholder memory node for admin-side reporting needs, without claiming that reporting is implemented.

## Current MVP Status

Needs Review. Existing memory and taskline references mention admin reports, but inspected source did not show a complete admin reports route, reporting API, or reporting dashboard.

## Source-Backed Summary

- Current source-backed admin functionality centers on coach verification review and a guarded admin settings placeholder.
- No complete `/admin/reports` frontend route was found in the inspected web app.
- No dedicated admin reports backend controller or service was found in the inspected API source.
- Admin reports should remain a Needs Review node until reporting scope, data sources, permissions, and UI are explicitly implemented or mapped.

## Related Routes

- No source-backed admin reports route was found.

## Related Code Areas

- `Questline_memory/04 - MVP Taskline/MVP Taskline Index.md`
- `Questline_memory/01 - Maps/MVP Status Map.md`
- `Questline_memory/Admin User Management.md`

## Related Product Memory

- [[Admin User Management]]
- [[Admin Review]]
- [[Audit Logs]]
- [[Needs Review]]

## Frontend Impact

Do not add admin reports navigation or dashboard claims until reports are implemented or formally scoped.

## Backend Impact

No source-backed reports API was found. Reporting permissions, aggregation logic, exports, and audit behavior remain open.

## Needs Review

- Confirm whether admin reports remain MVP scope or move post-MVP.
- Define which reports are required, who can view them, and what data can be exposed.
- Confirm whether report access should be audited.
