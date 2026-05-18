# QuestLine Codex Instructions

Project: QuestLine Product
Repository purpose: clean app implementation repo for QuestLine MVP.

Important references:
- Questline_information/ contains product/project documentation.
- Read only the relevant docs for the current task.
- Do not rewrite Product Book or documentation unless explicitly requested.

Work style:
- Work on one small MVP task at a time.
- First explain the plan briefly.
- Then make minimal focused changes.
- Do not implement unrelated future features.
- Do not commit automatically unless the user explicitly asks.
- Before finishing, summarize changed files, commands run, and failures if any.

MVP scope:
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

Out of MVP:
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

Stack:
- pnpm workspace
- Next.js App Router
- TypeScript
- TailwindCSS
- shadcn/ui
- NestJS
- Prisma
- PostgreSQL

UI rules:
- Persian-first UI
- RTL-ready
- Mobile-first
- Premium, clean, operational, trustworthy
- No neon gaming style
- No childish gamification
- Keep microcopy short and practical

Database:
- PostgreSQL database name: Questline-Prudoct
- Local database user: postgres
- Local database password: 123
- Do not commit real .env files.
- Commit only .env.example with placeholders.

Quality gates:
- Run lint/typecheck/build checks when available.
- If checks cannot run, explain why.
