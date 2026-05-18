# QuestLine Codex UI Summary

Purpose:
This file is a short UI reference for Codex when implementing QuestLine frontend screens and components.

Visual direction:
- Premium
- Professional
- Trustworthy
- Operational
- Calm
- Modern sports SaaS
- Data-aware
- Mobile command center

Avoid:
- Neon gaming style
- Childish gamification
- Crypto dashboard feeling
- Generic fitness app look
- Cluttered cards
- Heavy animations
- Public social feed style

Language and direction:
- Persian UI must be RTL and right-aligned by default.
- English technical strings, routes, identifiers, and numbers can stay LTR.
- Keep Persian microcopy short and clear.
- Avoid long paragraphs inside UI.
- Use UTF-8 to avoid mojibake.

Typography:
- Persian body: Vazirmatn
- Persian headings: Estedad
- English: Inter

Mobile text scale:
- Page title: 20-24px
- Card title: 15-17px
- Body: 13-15px
- Metadata: 11-13px
- Badge: 11-12px

Light colors:
- Background: #F8FAFC
- Surface: #FFFFFF
- Surface Soft: #F9FAFB
- Primary / Deep Navy: #0F172A
- Accent Teal: #14B8A6
- Action Blue: #2563EB
- Success: #22C55E
- Warning: #F59E0B
- Error: #EF4444
- Border: #E2E8F0
- Text Primary: #0F172A
- Text Secondary: #475569
- Text Muted: #64748B

Dark colors:
- Background: #0B1220
- Shell: #07111F
- Surface: #111827
- Surface Soft: #161B26
- Elevated Surface: #1D2430
- Border: #243042
- Text Primary: #F8FAFC
- Text Secondary: #CBD5E1
- Text Muted: #94A3B8
- Accent Teal: #14B8A6
- Action Blue: #2563EB

Color rules:
- Teal: verification, intelligence, calm highlights, positive system status.
- Blue: primary actions.
- Green: success.
- Orange: warning.
- Red: error, block, reject, danger.
- Do not overuse bright colors.
- Prefer subtle badges, borders, and soft backgrounds.

Spacing and shape:
- Mobile page padding: 16px
- Card padding: 14-16px
- Card radius: 20-24px
- Button radius: 14-20px
- Minimum tap target: 44px
- Section gaps: 16-24px
- Respect bottom nav safe area.

Motion:
Allowed:
- Sheet slide
- Button feedback
- Card hover on desktop
- Subtle loading skeleton
- Success toast
- Step transition

Avoid:
- Heavy animation on every card
- Gaming hero animation inside app shell
- Distracting dashboard motion

Core UI components:
- Button
- Input
- Textarea
- Card
- Badge
- Tabs
- Sheet
- Modal
- Toast
- EmptyState
- LockedState
- LoadingSkeleton
- ErrorState
- StatusBadge
- ConfirmationSheet
- PageHeader

StatusBadge examples:
- تایید شده
- در انتظار بررسی
- نیازمند اصلاح
- رد شده
- فعال
- دعوت شده
- در انتظار تکمیل
- پایان‌یافته
- پرداخت شده
- معوق
- تمدید لازم
- حاضر
- غایب
- لغو شده
- موجه

EmptyState pattern:
- icon
- title
- one-line text
- primary action optional

Examples:
Title: هنوز ورزشکاری نداری
Text: اولین ورزشکار را دعوت کن تا رابطه تمرینی ساخته شود.
Action: دعوت ورزشکار

LockedState pattern:
- reason title
- short explanation
- next possible action

Examples:
Title: داشبورد هنوز فعال نیست
Text: بعد از تایید مربی، داشبورد کامل باز می‌شود.
Action: مشاهده وضعیت تایید

App shell:
Mobile coach/athlete:
- compact topbar
- scrollable content
- bottom navigation
- optional sticky primary action

Desktop coach/athlete:
- sidebar
- topbar
- main content
- optional right panel

Brand/logo rule:
Do not use raw img tags across many pages.
Later, centralize logo usage through a BrandLogo component.
Do not copy logo assets unless the task explicitly asks for logo integration.

Codex rule:
When implementing UI, keep screens practical and MVP-focused. Do not build futuristic marketplace, QP, guild, social-feed, or ML UI.
