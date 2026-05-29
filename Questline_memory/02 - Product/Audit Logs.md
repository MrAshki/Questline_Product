---
type: concept
project: QuestLine
status: partial
updated: 2026-05-29
---

# Audit Logs

## Purpose

Audit Logs record important administrative actions so sensitive review decisions can be traced.

## Current MVP Status

Partial. The backend data model and coach verification review write path are source-backed, but no complete audit-log browsing API or UI was found in the inspected source.

## Source-Backed Summary

- Prisma defines an `AuditLog` model with actor user, action, target type, target id, metadata, and created timestamp.
- The model is indexed by actor, action, target, and creation time.
- Admin coach verification review writes an audit log entry inside the same transaction as the review decision.
- The review audit metadata records the coach verification review event, previous status, new status, and discipline decision summaries.
- Current source evidence supports audit-log creation for admin coach verification review, not a general audit-log console.

## Related Routes

- No dedicated audit-log frontend route was found.
- No dedicated audit-log listing API was found.
- `POST /admin/coach-verifications/:id/review` writes audit-log records.

## Related Code Areas

- `apps/api/prisma/schema.prisma`
- `apps/api/src/admin-coach-verifications/admin-coach-verifications.service.ts`

## Related Product Memory

- [[Admin Review]]
- [[Admin User Management]]
- [[Role Access Review]]
- [[Needs Review]]

## Frontend Impact

Admin UI should not claim that audit-log browsing or export is complete until a source-backed admin surface exists.

## Backend Impact

Backend audit-log creation is currently source-backed for coach verification review decisions. Broader audit coverage, read APIs, retention policy, and actor/target normalization remain incomplete.

## Needs Review

- Add or map audit-log browsing only if it is in MVP scope.
- Confirm which admin actions must be audited before release.
- Confirm retention, export, and privacy rules for audit metadata.
