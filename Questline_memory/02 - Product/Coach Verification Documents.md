---
type: concept
project: QuestLine
status: mapped
updated: 2026-05-29
---

# Coach Verification Documents

## Purpose

Coach Verification Documents capture the identity and credential evidence used during coach verification and admin review.

## Current MVP Status

Mapped. Document metadata and submission validation are source-backed; storage/security operations beyond metadata should remain Needs Review unless separately implemented and mapped.

## Source-Backed Summary

- Coach verification submission requires a national ID document.
- Submission also requires either a sport certificate or credential document.
- Document payloads include type, storage key, optional file name, optional MIME type, and optional sport discipline id.
- If a document references a sport discipline, that discipline must be one of the selected disciplines and must be active.
- Resubmission replaces active document metadata by soft-deleting previous documents and creating new document records.
- Admin review detail displays document type, file name, MIME type, related discipline id, and storage key.
- The Prisma model stores document type, storage key, file name, MIME type, upload timestamp, optional sport discipline relation, and soft-delete timestamp.

## Related Routes

- `/coach/verification`
- `/admin/coach-verifications/[id]`
- `GET /coach/verification/status`
- `POST /coach/verification`
- `GET /admin/coach-verifications/:id`

## Related Code Areas

- `apps/web/app/coach/verification/page.tsx`
- `apps/web/app/admin/coach-verifications/[id]/page.tsx`
- `apps/api/src/coach-verification/dto/submit-coach-verification.dto.ts`
- `apps/api/src/coach-verification/coach-verification.service.ts`
- `apps/api/src/admin-coach-verifications/admin-coach-verifications.service.ts`
- `apps/api/prisma/schema.prisma`

## Related Product Memory

- [[Coach Verification]]
- [[Admin Review]]
- [[Admin User Management]]
- [[Sport Disciplines]]
- [[Needs Review]]

## Frontend Impact

Coach verification UI must collect enough document metadata for submission validation and should keep document display limited to admin review contexts. Document upload/storage UX should not imply completed security or file lifecycle behavior beyond what is source-backed.

## Backend Impact

Backend validation enforces required document categories and discipline consistency, then stores document metadata against the coach verification record.

## Needs Review

- Confirm file storage provider, signed-access policy, retention, deletion, and privacy review before release.
- Confirm whether document download/view actions require additional admin audit events.
- Confirm whether document previews should hide sensitive identifiers in the admin UI.
