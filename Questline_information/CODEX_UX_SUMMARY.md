# QuestLine Codex UX Summary

Purpose:
This file is a short UX reference for Codex when implementing QuestLine frontend tasks.

Core UX direction:
- Mobile-first web app / PWA-ready experience.
- Persian-first UI.
- RTL by default for Persian screens.
- Desktop is an expanded workspace, not the primary MVP target.
- Every page must answer:
  - What is the current status?
  - What is the next action?
  - What is locked and why?
  - What does the user need to do now?

Main MVP UX principle:
Operations before decoration.

MVP user roles:
- Coach
- Athlete
- Admin

Out of MVP:
- Public social feed
- Image/video posts
- Marketplace
- QP / Wallet / Cash-out
- Guild / Anjoman
- Group Quest
- ML-heavy personalization
- Wearable integration
- Native Android / iOS

Navigation rules:

Public:
- /
- /features
- /pricing
- /about
- /contact

Auth:
- /login
- /register
- /verify
- /role-selection
- No app shell.
- No bottom nav.
- Keep forms short.

Coach mobile nav:
1. Today
2. Athletes
3. Sessions
4. Messages
5. More

Athlete mobile nav:
1. Home
2. Sessions
3. Payments
4. Messages
5. More

Admin:
- Desktop-first is acceptable.
- Must still be usable on mobile.

Important UX states:
- loading
- empty
- error
- forbidden
- locked
- pending review
- needs more info
- approved
- rejected
- active
- pending setup
- renewal required
- payment overdue

Locked action rule:
Never silently hide important actions.
If an action is disabled, show a short reason.

Examples:
- این رابطه هنوز فعال نیست.
- برای این رشته تایید نشده‌ای.
- تمدید لازم است.
- داشبورد بعد از تایید مربی فعال می‌شود.

Auth UX:
- Register with mobile.
- Verify mobile if needed.
- User must select role after signup.
- Coach goes to coach verification.
- Athlete goes to athlete dashboard/invites.

Coach verification UX:
- Multi-step mobile flow.
- Identity
- Address/contact
- Sport disciplines
- Documents
- Bank/Sheba info
- Review and submit
- Coach dashboard stays locked until admin approval.

Coach dashboard UX:
Goal:
Coach understands today's work in 5 seconds.

Priority sections:
1. Today command header
2. Next session
3. Quick actions
4. Alerts
5. Today sessions
6. Athletes snapshot
7. Payments / renewals
8. Messages

Athlete dashboard UX:
Goal:
Athlete understands their active coach relationship, next sessions, payment status, and messages.

Relationship UX:
- Invite is not full access.
- ACTIVE relationship unlocks operations.
- PENDING_SETUP must show locked actions and reason.
- ENDED keeps history visible but operations locked.

Sessions UX:
- Session is the center of operations.
- Coach can create sessions only for ACTIVE relationships.
- Attendance must belong to a session.
- Athlete can view own sessions but must not see coach tools.

Payments UX:
- MVP payments are simple.
- No QP, wallet, cash-out, commission, or marketplace language.
- Show amount, due date, status, and related coach/athlete relationship.

Messaging UX:
- Basic text messaging only.
- Relationship-based.
- Must support report/block later.
- No public chat/feed in MVP.

Codex rule:
When implementing a frontend task, read this file plus the specific task docs. Do not read the entire Product Book unless needed.
