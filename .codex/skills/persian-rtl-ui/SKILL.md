# QuestLine Persian RTL UI Skill

## Purpose
Use this skill whenever working on QuestLine frontend UI, especially Persian RTL pages, mobile-first layouts, app shells, dashboards, auth pages, session pages, and visual polish tasks.

QuestLine is a Persian-first, mobile-first sports operations product. The UI must feel like a premium mobile web app / PWA, not a generic desktop dashboard.

## Core UI Direction
QuestLine UI should feel:
- premium
- calm
- operational
- trustworthy
- compact
- mobile-app-like
- sports SaaS, not generic fitness app
- professional, not childish or neon gaming

Avoid:
- bulky cards
- oversized empty blocks
- desktop-first layouts
- random gradients
- noisy animations
- fake game UI
- mojibake Persian text
- LTR-looking Persian layouts

## Persian / RTL Rules
- Persian UI must be RTL by default.
- Persian text should be right-aligned unless there is a clear reason not to.
- Avatar/profile identity in Persian app headers should usually be on the far right.
- English technical strings, route paths, and code stay LTR.
- Do not mix Persian and English in ways that break visual order.
- Keep Persian microcopy short, practical, and natural.
- Avoid long explanatory sentences inside cards.
- Preserve UTF-8 output and avoid mojibake.

Good Persian examples:
- «جلسه‌ای ثبت نشده.»
- «تمدید لازم است.»
- «دعوت ورزشکار»
- «در انتظار بررسی»
- «نیاز به تکمیل»
- «مشاهده جلسات»

Bad examples:
- Long formal paragraphs inside UI cards
- Corrupted Persian text
- Repeated user identity labels beside avatar
- English-first visual order on Persian screens

## Mobile-first Layout Rules
Design for mobile first.

Use:
- page padding around 16px
- card padding around 14–16px
- card radius around 20–24px
- button height/tap target at least 44px
- section gaps around 16–24px
- compact headers
- bottom navigation on mobile
- safe-area padding for bottom nav
- centered mobile-width composition for simple flows

Avoid:
- full desktop-width simple forms
- huge vertical gaps
- oversized page headers
- heavy sidebar-like mobile UI
- cards that look empty because of too much padding

## Visual Language
Default workspace:
- light background
- soft surfaces
- subtle borders
- soft shadows
- clean spacing

Use deep navy only for:
- priority cards
- command cards
- next-session cards
- auth hero
- important dashboard focus areas

Do not turn the whole workspace into a dark page unless explicitly requested.

Teal is the main calm accent:
- primary actions
- active bottom nav
- soft highlights
- verification/supportive states

Blue is acceptable for verified coach check/badge.

## Brand Logo Rules
Use centralized BrandLogo component whenever possible.

Preferred active logo files:
- /brand/logo/questline-logo-light-full.png
- /brand/logo/questline-logo-dark-full.png
- /brand/logo/questline-logo-light-mark.png
- /brand/logo/questline-logo-dark-mark.png

Use:
- full logo for auth/landing/major brand areas
- mark logo for mobile topbar, small app identity, avatar placeholder, loading
- dark logo on dark surfaces
- light logo on light surfaces

Do not:
- use raw img tags repeatedly across pages
- create duplicate logo filenames
- edit original asset/logo files
- stretch logos
- render full logo as a tiny square because the PNG canvas is square

If logo has transparent padding, fix visual sizing with wrapper/container classes, not by editing the asset.

## Dashboard Header Rules
For coach and athlete dashboards:
- Avatar should be far right in RTL.
- Do not repeat user name beside the avatar if the greeting already shows it.
- Athlete header should not show extra role labels like «ورزشکار» or «نمای پایه» beside avatar.
- Coach header should not show repeated identity rows like name + sport label beside avatar.

Coach verification:
- If approved, show a compact blue verified check near the avatar.
- If not approved, do not show blue check.
- Show short Persian status text:
  - DRAFT → «تکمیل نشده»
  - PENDING_REVIEW → «در انتظار بررسی»
  - NEEDS_MORE_INFO → «نیاز به تکمیل»
  - REJECTED → «رد شده»
  - SUSPENDED → «تعلیق شده»
  - fallback → «وضعیت نامشخص»

Do not add backend logic for verification display. Use existing frontend data only.

## Placeholder / Fallback UI Rules
Frontend-only visual placeholders are allowed only when needed to complete the UI skeleton.

Rules:
- Keep placeholder data local to the UI file or clearly named helper.
- Use names like:
  - coachDashboardVisualFallback
  - athleteDashboardVisualFallback
  - sessionVisualFallback
- Do not mix fallback objects with API response objects.
- If real API data exists, prefer real data.
- If data is empty, show polished empty/fallback UI instead of huge blank cards.
- Do not pretend future features are functional.
- Do not create fake backend behavior.
- Do not add new API calls.
- Do not add new routes.
- Do not copy exact fake names from mockup images.

Allowed visual placeholder examples:
- passive notification icon
- passive calendar icon
- disabled payment/message card
- compact fallback KPI values
- empty next-session card with existing CTA

Forbidden:
- enabling payments before payment task
- enabling messages before messaging task
- enabling attendance before attendance task
- adding QP/wallet/marketplace/guild functionality

## Bottom Navigation Rules
Mobile bottom nav should be:
- light
- compact
- safe-area aware
- icon + short label
- active state teal
- inactive muted gray/navy
- no oversized active pill
- no giant nav height

Coach bottom nav:
- امروز
- ورزشکاران
- جلسات
- پیام‌ها
- بیشتر

Athlete bottom nav:
- خانه
- جلسات
- پرداخت‌ها
- پیام‌ها
- بیشتر

Future/disabled items can appear visually only if already part of current shell, but must not become functional before their task.

## Reference Image Workflow
When reference images exist, inspect them before planning or editing.

Current reference folder:
Questline_information/ui-reference/

Known references:
- login-page.png → /login
- coache-dashboard.png → /coach/dashboard
- athele-dashboard.png → /athlete/dashboard

Use reference images for:
- composition
- spacing
- hierarchy
- card shape
- bottom nav feel
- dark priority card treatment

Do not copy:
- exact fake names
- exact avatars
- fake counts
- unavailable feature behavior

## File Scope Discipline
For UI polish tasks, prefer touching only relevant frontend files.

Usually allowed:
- apps/web/app/... page files
- apps/web/components/shells/index.tsx
- apps/web/components/brand/BrandLogo.tsx
- apps/web/components/ui/index.tsx only if needed
- apps/web/app/globals.css only for small shared visual support

Do not touch unless explicitly requested:
- apps/api
- Prisma schema
- database
- auth logic
- API contracts
- Product Book docs
- original asset/logo files
- unrelated pages
- apps/web/src duplicate folders

## Testing
After UI changes run:
cmd /c pnpm --filter @questline/web lint
cmd /c pnpm --filter @questline/web typecheck
cmd /c pnpm --filter @questline/web build
git diff --check

For protected page screenshots, API and web may both need to run:
cmd /c pnpm --filter @questline/api dev
cmd /c pnpm --filter @questline/web dev

If screenshots only show guest/auth-checking state, report that clearly.
Do not claim authenticated dashboard UI was verified unless a valid session was used.

## Reporting
After implementation, summarize:
- changed files
- what changed visually
- what placeholder/fallback data was added, if any
- how RTL was preserved
- test results
- any remaining issue

Never commit unless explicitly told to commit.
