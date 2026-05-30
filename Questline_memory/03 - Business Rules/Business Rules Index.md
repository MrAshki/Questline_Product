---
type: business-rules-index
project: QuestLine
status: mapped
updated: 2026-05-28
---

# Business Rules Index

## Purpose

This index tracks source-backed QuestLine MVP business rules as standalone Obsidian pages.

## MVP Rule Pages

### Quest Rules

- [[BR-Quest-Public-Private]] - status: mapped
- [[BR-Quest-Publish-Gate]] - status: mapped
- [[BR-Payment-Activation]] - status: mapped
- [[BR-Attendance-Paid-Only]] - status: mapped
- [[BR-Coach-Dashboard-Gating]] - status: mapped

### Payment Rules

- [[BR-Payment-Activation]]
- [[BR-Attendance-Paid-Only]]
- [[Payments MVP Status]]

### Attendance Rules

- [[BR-Attendance-Paid-Only]]

### Coach Verification Rules

- [[BR-Coach-Dashboard-Gating]]

## Related Maps

- [[Project Graph Map]]
- [[Backend Modules Map]]
- [[Frontend Routes Map]]
- [[Prisma Data Model Map]]
- [[MVP Status Map]]
- [[Architecture Index]]
- [[Review Index]]
- [[Decision Index]]

## MVP Scope Guardrails

These rule pages should stay focused on MVP scope:

- Auth
- Role selection
- Coach verification
- Admin review
- Coach-athlete relationship
- Athlete management
- Sessions
- Attendance
- Simple payments
- Basic messaging
- Coach dashboard
- Athlete dashboard
- PWA-ready web app

Out-of-MVP topics should not be promoted into MVP rules unless source documents explicitly re-scope them:

- QP
- Wallet
- Cash-out
- Marketplace
- Guild / Anjoman
- Group Quest
- Guild Bank
- Event Vault
- ML
- Wearables
- Native Android
- Native iOS
- Public social feed

## Needs Review

- Payment UI routes remain incomplete or missing in the current frontend route map.
- Payment status/result frontend surfaces need final implementation.
- Messaging UI/backend remains incomplete in the broader MVP maps and is not covered by this first rule set.
- Future enum placeholders such as `GUILD_QUEST` and `CLUB_EVENT` must remain outside MVP unless explicitly re-scoped.
