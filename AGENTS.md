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

## QuestLine UI Foundation Rules

These rules are mandatory for all frontend work in `apps/web`.

### Mobile-first layout
- QuestLine is a mobile-first web app.
- Mobile pages must have safe horizontal padding: minimum `16px`.
- Cards, forms, borders, and panels must never touch viewport edges.
- Desktop layouts may expand, but content must not stretch like a magnet unless the page is intentionally a dashboard workspace.

### Auth layout
- Auth pages must use `AuthShell`.
- Auth pages must not use sidebar, bottom nav, or full app shell.
- Auth content should be centered and constrained.
- Preferred auth content max width: around `420px` to `448px`.
- Register routes to `/login` after success because backend register is tokenless.
- Login routes users without role to `/role-selection`.
- Role selection only offers `COACH` and `ATHLETE`.
- If target role routes do not exist yet, show a clean Persian success/next-step state.

### Components
- Prefer shared components from `apps/web/components/ui`.
- Prefer central fixes in shared components/shells over page-specific hacks.
- Use shared `Card`, `Button`, `Input`, `Toast`, `PageHeader`, and shell components where possible.
- Cards should use soft rounded corners, subtle borders, and proper internal padding.
- Buttons and inputs must stay inside cards with proper spacing.

### CSS and Tailwind
- Prefer existing tokens/classes from Tailwind config and `globals.css`.
- Do not add dangerous universal overrides like:
  - `* { border-radius: ... }`
  - forced width/margin rules on all `div`
- Do not create random one-off spacing hacks only for one page.
- If shared classes are added, ensure Tailwind scans their folder.

### Persian / RTL
- Persian UI must be readable UTF-8.
- Avoid mojibake/corrupted Persian text.
- Persian UI must be RTL and right-aligned by default.
- English technical text and numbers may remain LTR where needed.

### Scope discipline
- Do not touch `apps/api` during frontend-only tasks.
- Do not touch `asset/` unless the task is explicitly about assets.
- Do not touch Product Book docs during app implementation tasks.
- Do not create future routes/features unless the current task explicitly asks for them.
- Always summarize changed files, commands run, failures, and do not commit unless asked.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the Graphify CLI or the local `.codex/skills/graphify` skill before doing anything else.

Rules:
- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).

