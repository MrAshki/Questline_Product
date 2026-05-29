# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Critical Working Rules

- Before starting any implementation task, first produce a clear implementation plan and wait for user approval.
- Do not edit files, run destructive commands, commit, push, or create broad refactors without explicit user approval.
- Work one small task at a time.
- After implementation, always support review before commit.
- Review files must be created under `C:\Users\ashkriz\Desktop\QL\Questline_Product\Review`.
- Review files must never be committed.
- Preserve Persian UTF-8 text. Avoid mojibake when editing Persian UI strings.
- Do not introduce out-of-scope future features such as wallet, marketplace, guild/anjoman, ML, native mobile, or public social feed unless explicitly requested.
- Prefer minimal, focused changes that follow the existing architecture and naming.
- For UI work, do not run browser screenshot/visual verification unless the user explicitly asks.
- When changing Prisma schema, run Prisma validate/generate and mention any required database action.
- After code changes, validate with the relevant commands: `pnpm lint`, `pnpm typecheck`, and build only when appropriate.

## Commands

All commands run from the repo root using pnpm and Turborepo. Each app can also be run directly from its directory.

```bash
# Development (runs both apps concurrently via Turbo)
pnpm dev

# Build all packages and apps
pnpm build

# Lint
pnpm lint

# Type check
pnpm typecheck

# API only (from apps/api/)
pnpm --filter @questline/api dev
pnpm --filter @questline/api lint
pnpm --filter @questline/api typecheck

# Web only (from apps/web/)
pnpm --filter @questline/web dev
pnpm --filter @questline/web lint
pnpm --filter @questline/web typecheck

# Prisma (run from apps/api/)
pnpm --filter @questline/api prisma:generate    # after schema changes
pnpm --filter @questline/api prisma:db-push     # push schema to local DB
pnpm --filter @questline/api prisma:validate    # validate schema
pnpm --filter @questline/api prisma:studio      # open Prisma Studio
pnpm --filter @questline/api prisma:format      # format schema.prisma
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
- PostgreSQL DB name is `Questline-Prudoct` (note the typo — it's the real DB name).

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

Turborepo orchestrates builds; `packages/*` are built before `apps/*`. Packages are referenced as `@questline/shared` and `@questline/config`.

### API (`apps/api`)

NestJS with Prisma ORM on PostgreSQL. Global prefix is `/api`.

**Module pattern:** Each domain is a self-contained folder with `*.module.ts`, `*.controller.ts`, `*.service.ts`, and `dto/` subfolder. Auth is applied per-route via `AuthGuard`.

**Auth flow:** JWT access tokens (short-lived, 15m) + refresh tokens (30d). The `AuthGuard` validates the access token and also checks the `UserSession` row is still `ACTIVE` and not revoked. The `@CurrentUser()` decorator exposes `request.auth.user` (a `SafeUser`) in controllers.

**Response envelope:** All successful responses from controllers return plain objects wrapped by `apiSuccess()` → `{ success: true, data: ... }`. Errors are handled by `ApiExceptionFilter` which maps NestJS/HTTP exceptions to the same shape with `success: false`.

**Key modules:**
- `auth` — register, login, refresh, logout, role selection
- `coach-athletes` — coach-athlete relationships (`CoachAthleteConnection`)
- `coach-quests` — quests, quest sessions, participants, attendance
- `coach-sessions` — private 1:1 training sessions
- `payments` — payment records against connections or quests
- `coach-verification` — coach identity/document verification
- `admin-coach-verifications` — admin review of coach verifications
- `profiles` — coach/athlete profile endpoints
- `follows` — follow/unfollow between users
- `calendar` — unified calendar for coaches and athletes
- `attendance` — attendance for private sessions
- `athlete-quests`, `athlete-sessions`, `athlete-invites`, `athlete-relationship-setup` — athlete-side views

**Prisma schema** lives at `apps/api/prisma/schema.prisma`. Key design decisions:
- All PKs are UUIDs.
- Soft-delete pattern (`deletedAt`) on most models.
- Currency amounts are `Decimal(14, 0)` in IRR (Iranian Rial — no fractional units needed).
- `QuestParticipant.paymentStatus` is separate from the `Payment` table; payments track individual payment records against connections or quests.

### Web (`apps/web`)

Next.js 15 App Router. All pages are under `apps/web/app/` using folder-based routing.

**Auth storage:** Client-side only, stored in `localStorage` via `lib/auth-storage.ts`. Keys are `questline.accessToken`, `questline.refreshToken`, `questline.user`. No server-side sessions.

**API client:** `lib/auth-client.ts` contains all typed API functions and domain types for the web. The internal `request()` function handles the `{ success, data }` envelope and throws on failure. Error messages fall back to Persian (`"درخواست انجام نشد. دوباره تلاش کن."`).

**Shell components** (`components/shells/`):
- `AuthShell` — centered card layout for auth pages (login, register, role-selection)
- `CoachAppShell` — full app layout with `CoachBottomNav` and account header
- `AthleteAppShell` — full app layout with `AthleteBottomNav`
- `AdminShell` — wide layout with `AdminBottomNav`

**Theme:** Light/dark toggle stored in `localStorage` under `questline.theme`. Injected inline before React hydration to prevent flash. Dark mode uses Tailwind's `class` strategy.

**Tailwind tokens:** The design system uses CSS variables mapped to Tailwind utilities — `background`, `surface`, `elevated`, `priority`, `foreground`, `secondary`, `muted`, `accent`, `action`, `success`, `warning`, `danger`. Custom spacing tokens: `page`, `card`, `section`, `control`. Custom radii: `card`, `control`, `badge`.

**Route structure:**
- `/login`, `/register`, `/role-selection` — auth flow
- `/coach/*` — coach area (dashboard, athletes, quests, sessions, calendar, profile)
- `/athlete/*` — athlete area (dashboard, quests, sessions, calendar, profile)
- `/admin/*` — admin area (coach verifications)

### Packages

**`@questline/shared`:** The single source of truth for all domain enum values (as `const` objects + types). Both the API and web import from here. Avoids string duplication between Prisma enums and frontend types.

**`@questline/config`:** Minimal — just `defaultApiPort` and `readOptionalEnv`.

## UI Conventions

- **Persian-first, RTL.** Root `<html>` has `lang="fa" dir="rtl"`. All user-facing copy is in Persian.
- **Mobile-first.** Pages are designed for ~375–430px screens. Use `CoachAppShell`/`AthleteAppShell` which constrain to `max-w-[480px]`.
- **No server components for auth-gated pages.** Auth state is entirely client-side (localStorage), so auth-dependent pages must be client components.
- **Auth post-register:** Register endpoint does not return tokens. After registration, redirect to `/login`.
- **After login:** Users with no role go to `/role-selection`. Role selection only offers `COACH` and `ATHLETE`.

## MVP Scope

In scope: Auth, role selection, coach verification, admin review, coach-athlete relationships, sessions, attendance, payments (simple), quests, athlete dashboard, coach dashboard.

Out of scope for MVP: Wallet, marketplace, guild/anjoman, group quests, native mobile apps, public social feed, ML, wearables.

## graphify

This project has a knowledge graph at `graphify-out/`. When the user types `/graphify`, use the Graphify CLI or `.codex/skills/graphify` skill. Use `graphify query`, `graphify path`, and `graphify explain` for codebase questions before raw source browsing. After modifying code, run `graphify update .` to keep the graph current.
