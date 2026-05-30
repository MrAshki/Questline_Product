# Key Decisions

Top-level summary of durable QuestLine decisions.

Formal ADRs and the full decision index live in `Questline_memory/09 - Decisions/`.
This file captures the highest-level anchoring decisions only.

---

## Memory source of truth
`Questline_memory/` is the project knowledge vault.
`CLAUDE.md` is the execution memory.
Obsidian-Mind is used as an intelligence/template source only — not copied wholesale into QuestLine.

## MVP scope discipline
MVP includes: auth, role selection, coach verification, admin review, coach-athlete relationships,
sessions, attendance, simple payments, quests, athlete dashboard, coach dashboard.

Out of MVP: wallet, marketplace, guild/anjoman, group quests, ML, native mobile apps, public social feed,
real payment gateway, escrow, commission logic.

## Persian-first, RTL, mobile-first
All user-facing copy is Persian. Root HTML uses `lang="fa" dir="rtl"`.
Pages target ~375–430px screens and use the shell component pattern.
All user-facing copy must live in locale catalogs (`fa.json`, `en.json`); no hardcoded strings in pages or components. See [[Patterns]] -- i18n pattern.

## Auth storage
Client-side only via `localStorage`. No server-side sessions.
Auth-gated pages must be client components.

## Payment gating
Quest participation actions and attendance are gated behind active/paid payment status.
`QuestParticipant.paymentStatus` is the gate field; the `Payment` table tracks individual records.

---

For formal ADRs see: `Questline_memory/09 - Decisions/Decision Index.md`
