---
type: concept
project: QuestLine
area: product
status: partial
updated: 2026-05-29
---

# Quest Enrollment

## Purpose

Quest Enrollment is the athlete-side join flow that connects quest visibility, terms acceptance, checkout, payment status, and participant activation.

## Source-Backed Summary

- Athlete quest APIs expose list, detail, terms acceptance, and checkout start.
- Public quests are visible to athletes when published or active.
- Private quests are visible to matching invited participants by user, athlete profile, or phone.
- Accepting terms finds or creates a quest participant for a visible public quest, or updates the matching private participant.
- If a quest has no payment requirement, terms acceptance can activate the participant with waived payment status.
- If payment is required, terms acceptance moves the participant to pending payment and returns a checkout URL.
- Starting checkout requires accepted terms, athlete user/profile links, and a valid paid quest amount.
- Current route maps note that athlete payment UI and checkout routes are incomplete or missing, so this flow is partial from the frontend perspective.

## Related Code Areas

- `apps/web/app/athlete/quests/page.tsx`
- `apps/web/app/athlete/quests/[id]/page.tsx`
- `apps/api/src/athlete-quests/athlete-quests.controller.ts`
- `apps/api/src/athlete-quests/athlete-quests.service.ts`
- `apps/api/src/payments/payments.service.ts`

## Related Product Memory

- [[Quest System]]
- [[Payments]]
- [[Payment Activation]]
- [[Athlete Dashboard]]
- [[PaymentsModule]]

## Needs Review

- Athlete checkout/payment result frontend routes are not fully mapped as implemented.
- Payment activation page/node remains weak unless separately hydrated.
