# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Session Start Protocol

Before starting any task, always:
1. Read this file completely
2. Read `Questline_memory/00 - System/Claude Memory Entry.md` and `North Star.md`
3. Read the most recent daily log in `Questline_memory/04 - Daily Logs/` to restore continuity from the previous session (skip if none exists)
4. Read only the relevant memory nodes for the task (use `Memory Index.md` to navigate; do not bulk-read all of `Questline_memory/`)
5. If the task involves product rules or business logic, read the relevant files from the Obsidian vault (`C:\Users\ashkriz\Desktop\QL\Questline-obsidian`)
6. Produce a clear implementation plan and wait for user approval
7. Never start implementation without explicit approval

Prefer `/ql-start` (reads execution memory + latest daily log) at the beginning of a session and `/ql-wrap-up` (writes the daily log) at the end.

## Session End Protocol (Smart Memory)

Session continuity is maintained by two layers:
- **Session Digest** (`Questline_memory/00 - System/Session Digest.md`) -- appended automatically by the `SessionEnd` hook with raw git changes + timestamp.
- **Daily Logs** (`Questline_memory/04 - Daily Logs/YYYY-MM-DD.md`) -- written by `/ql-wrap-up` using `_Template.md`, summarizing what was done, decided, validated, and the next step.

Promote durable items from daily logs to their canonical nodes (`09 - Decisions/`, `00 - System/Gotchas.md`, `00 - System/Patterns.md`). Daily logs and Session Digest are memory, not code, and are never review files.

## Critical Working Rules

- Before starting any implementation task, first produce a clear implementation plan and wait for user approval.
- Do not edit files, run destructive commands, commit, push, or create broad refactors without explicit user approval.
- Work one small task at a time. If a task is large, propose a split first and wait for approval before breaking into subtasks.
- After implementation and validation, agents may stage all intended changed files for review.
- Agents must never commit or push unless the user explicitly approves after manual review.
- Review/ files are NOT created by default. Create one only when the user explicitly asks. If they exist, keep them unstaged and never stage or commit them. Path if created: `C:\Users\ashkriz\Desktop\QL\Questline_Product\Review`.
- Agent final output after implementation is a short report only: Done, Changed files, Validation, Blockers/Issues, Git status.
- Preserve Persian UTF-8 text. Use Unicode escapes in PowerShell to avoid mojibake when editing Persian UI strings.
- Do not introduce out-of-scope future features such as wallet, marketplace, guild/anjoman, ML, native mobile, or public social feed unless explicitly requested.
- Prefer minimal, focused changes that follow the existing architecture and naming.
- For UI work, do not run browser screenshot/visual verification unless the user explicitly asks.
- Avoid markdown tables in agent/Claude Code output by default. Use plain headings and bullet lists instead (plain text is easier to copy). Tables are allowed only when the user explicitly asks for one.
- When changing Prisma schema, run Prisma validate/generate and mention any required database action.
- After code changes, validate with the relevant commands: `pnpm lint`, `pnpm typecheck`, and build only when appropriate.
- Open files with `cursor <path>`, not `code <path>`.
- Any deviation from reference docs must be flagged clearly before proceeding.
- `d` in workflow means done -- proceed to commit.

## Task Intensity Levels

- **low** -- small fix, single file, no architecture impact
- **normal** -- standard feature, 1-3 files, follows existing pattern
- **high** -- multi-file, new module or complex logic
- **extra high** -- heavy/precise task, schema changes, cross-module impact

## Workflow

```
plan -> approval -> implementation -> validation -> stage -> user review -> commit
```

## PowerShell Commands

Always start with:
```powershell
cd "C:\Users\ashkriz\Desktop\QL\Questline_Product"
```

Commit script format:
```powershell
$files = @("path/to/file1.ts", "path/to/file2.ts")
git add -- $files
# unstage review files if accidentally staged
git commit -m "feat: description"
git push
git status
```

## Commands

All commands run from the repo root using pnpm and Turborepo.

```bash
# Development
pnpm dev

# Build
pnpm build

# Lint
pnpm lint

# Type check
pnpm typecheck

# API only
pnpm --filter @questline/api dev
pnpm --filter @questline/api lint
pnpm --filter @questline/api typecheck

# Web only
pnpm --filter @questline/web dev
pnpm --filter @questline/web lint
pnpm --filter @questline/web typecheck

# Prisma (run from apps/api/)
pnpm --filter @questline/api prisma:generate
pnpm --filter @questline/api prisma:db-push
pnpm --filter @questline/api prisma:validate
pnpm --filter @questline/api prisma:studio
pnpm --filter @questline/api prisma:format
```

## Environment Setup

Copy `.env.example` to `.env` in the repo root. Required vars:

```
DATABASE_URL=postgresql://postgres:123@localhost:5432/Questline-Prudoct?schema=public
JWT_SECRET=...
JWT_REFRESH_SECRET=...
NEXT_PUBLIC_API_URL=http://localhost:4000/api
CORS_ORIGIN=http://localhost:3000
```

- API runs on port `4000`, web on port `3000`.
- PostgreSQL DB name is `Questline-Prudoct` (note the typo -- it's the real DB name).

## Paths

- Repo: `C:\Users\ashkriz\Desktop\QL\Questline_Product`
- Obsidian vault (product knowledge): `C:\Users\ashkriz\Desktop\QL\Questline-obsidian`
- Memory vault: `C:\Users\ashkriz\Desktop\QL\Questline_Product\Questline_memory`
- Review files: `C:\Users\ashkriz\Desktop\QL\Questline_Product\Review`

## Architecture

### Monorepo structure

```
apps/
  api/        NestJS backend (port 4000)
  web/        Next.js 15 App Router frontend (port 3000)
packages/
  shared/     Enums, domain types, and constants shared across both apps
  config/     Minimal shared utilities (env reading, default port)
```

### API (`apps/api`)

NestJS with Prisma ORM on PostgreSQL. Global prefix is `/api`.

**Module pattern:** Each domain is a self-contained folder with `*.module.ts`, `*.controller.ts`, `*.service.ts`, and `dto/` subfolder. Auth is applied per-route via `AuthGuard`.

**Auth flow:** JWT access tokens (15m) + refresh tokens (30d). `AuthGuard` validates the access token and checks `UserSession` row is `ACTIVE`. `@CurrentUser()` exposes `request.auth.user` (a `SafeUser`) in controllers.

**Response envelope:** `apiSuccess()` -> `{ success: true, data: ... }`. Errors -> `ApiExceptionFilter` -> `{ success: false, ... }`.

**Key modules:**
- `auth` -- register, login, refresh, logout, role selection
- `coach-athletes` -- coach-athlete relationships (`CoachAthleteConnection`)
- `coach-quests` -- quests, quest sessions, participants, attendance
- `coach-sessions` -- private 1:1 training sessions
- `payments` -- payment records against connections or quests
- `coach-verification` -- coach identity/document verification
- `admin-coach-verifications` -- admin review of coach verifications
- `profiles` -- coach/athlete profile endpoints
- `follows` -- follow/unfollow between users
- `calendar` -- unified calendar for coaches and athletes
- `attendance` -- attendance for private sessions
- `athlete-quests`, `athlete-sessions`, `athlete-invites`, `athlete-relationship-setup` -- athlete-side views

**Prisma schema** at `apps/api/prisma/schema.prisma`:
- All PKs are UUIDs
- Soft-delete pattern (`deletedAt`) on most models
- Currency amounts are `Decimal(14, 0)` in IRR
- `QuestParticipant.paymentStatus` is separate from the `Payment` table

### Web (`apps/web`)

Next.js 15 App Router. Pages under `apps/web/app/`.

**Auth storage:** Client-side only in `localStorage` via `lib/auth-storage.ts`. Keys: `questline.accessToken`, `questline.refreshToken`, `questline.user`.

**API client:** `lib/auth-client.ts` -- typed API functions. `request()` handles `{ success, data }` envelope. Error fallback: [Persian: "request failed, try again"].

**Shell components** (`components/shells/`):
- `AuthShell` -- centered card layout for auth pages
- `CoachAppShell` -- full app layout with `CoachBottomNav`
- `AthleteAppShell` -- full app layout with `AthleteBottomNav`
- `AdminShell` -- wide layout with `AdminBottomNav`

**Theme:** Light/dark toggle in `localStorage` under `questline.theme`. Dark mode uses Tailwind `class` strategy.

**Tailwind tokens:** CSS variables mapped to utilities -- `background`, `surface`, `elevated`, `priority`, `foreground`, `secondary`, `muted`, `accent`, `action`, `success`, `warning`, `danger`. Custom spacing: `page`, `card`, `section`, `control`. Custom radii: `card`, `control`, `badge`.

**Route structure:**
- `/login`, `/register`, `/role-selection` -- auth
- `/coach/*` -- coach area (dashboard, athletes, quests, sessions, calendar, profile, payments, verification)
- `/athlete/*` -- athlete area (dashboard, quests, sessions, calendar, profile, payments)
- `/admin/*` -- admin area (coach verifications)

### Packages

**`@questline/shared`:** Single source of truth for domain enum values. Both API and web import from here.

**`@questline/config`:** Minimal -- `defaultApiPort` and `readOptionalEnv`.

## UI Conventions

- **Persian-first, RTL.** Root `<html>` has `lang="fa" dir="rtl"`.
- **Mobile-first.** ~375-430px screens. Shells constrain to `max-w-[480px]`.
- **No server components for auth-gated pages.** Auth is client-side (localStorage).
- **Auth post-register:** Register does not return tokens. Redirect to `/login`.
- **After login:** No-role users go to `/role-selection`.

## MVP Scope

**In scope:** Auth, role selection, coach verification, admin review, coach-athlete relationships, sessions, attendance, payments (simple), quests, athlete dashboard, coach dashboard, coach analytics, notifications, coach verification flow, calendar.

**Out of scope:** Wallet, marketplace, guild/anjoman, group quests, native mobile apps, public social feed, ML, wearables, QP, XP, real payment gateway.

**Current status:** Tasks 1-13 complete. Key commits: `1c47e54`, `e75b459`, `62a895f`, `c61c337`, `b34c626`.

**Coach verification path:** `apps/web/src/app/coach/verification` -- two pages: documents and disciplines. Dashboard viewable pre-verification; operational actions gated behind the identity-verification (Ehraz Hoviyyat) modal.

**Known post-MVP polish item:** Assessment test flow -- progress counts optional unanswered questions as valid (may show 3/3 incorrectly).

## graphify

Knowledge graph at `graphify-out/`. Use `graphify query`, `graphify path`, `graphify explain` for codebase questions before raw source browsing. After modifying code, run `graphify update .`.

## Project Memory Vault

Read when needed: `@Questline_memory/00 - System/Claude Memory Entry.md`

Durable technical memory, agent docs, decisions, daily logs, patterns, gotchas, and implementation notes are written English-first; Persian UI copy stays Persian and byte-preserved. See `Questline_memory/00 - System/Memory Language Standard.md`.
