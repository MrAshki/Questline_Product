---
type: concept
project: QuestLine
status: mapped
updated: 2026-05-29
---

# Calendar

## Purpose

Map how QuestLine MVP calendar surfaces expose scheduled work to coaches and athletes without expanding into future event or social features.

## Current MVP Status

Calendar is present in the current route, API, and data-model maps. Coach and athlete calendar routes exist, and backend calendar APIs are present. Quest-session calendar behavior is source-backed; private-session calendar behavior is less clear and remains Needs Review.

## Source-Backed Summary

Coach calendar is available at `/coach/calendar` and calls the coach calendar API through the web client. The backend exposes `GET /coach/calendar` through `CoachCalendarController` and filters `CalendarEvent` records by the signed-in coach profile.

Athlete calendar is available at `/athlete/calendar` and calls the athlete calendar API. The backend exposes `GET /athlete/calendar` through `AthleteCalendarController` and only returns quest-session calendar events where the athlete has a matching quest participant record.

Quest sessions create linked calendar events. `CoachSessionsService` creates a `CalendarEvent` with `sourceType: QUEST_SESSION`, `accessScope: PARTICIPANTS`, and a `QuestSession.calendarEventId` link when a coach creates a quest session.

Quest visibility and calendar visibility are related but not identical. Athlete quest discovery is based on visible public/private quest participation rules, while athlete calendar visibility is based on matching participant identity for quest sessions. Athlete calendar can show participant status, payment status, and attendance status for visible quest sessions.

Coach calendar counts quest participants using active participants with `PAID` or `WAIVED` payment status. This keeps calendar attendance summaries aligned with the paid/active attendance rule.

## Related Code Areas

- `apps/web/app/coach/calendar/page.tsx`
- `apps/web/app/athlete/calendar/page.tsx`
- `apps/web/components/shells/navigation/CoachBottomNav.tsx`
- `apps/web/components/shells/navigation/AthleteBottomNav.tsx`
- `apps/api/src/calendar/coach-calendar.controller.ts`
- `apps/api/src/calendar/athlete-calendar.controller.ts`
- `apps/api/src/calendar/calendar.service.ts`
- `apps/api/src/coach-sessions/coach-sessions.service.ts`
- `apps/api/prisma/schema.prisma`

## Related Product Memory

- [[Frontend Routes Map]]
- [[Backend Modules Map]]
- [[Prisma Data Model Map]]
- [[MVP Status Map]]
- [[Quest System]]
- [[Attendance]]
- [[BR-Attendance-Paid-Only]]
- [[BR-Quest-Publish-Gate]]

## Frontend Impact

Calendar should remain a practical weekly schedule surface. Coach calendar links to quest management and quest creation. Athlete calendar should show the athlete's own quest sessions and readable status badges for calendar, participant, payment, and attendance state.

## Backend Impact

Backend calendar APIs remain the source of truth for event visibility. Quest-session calendar events should stay linked to quest sessions, participant identity, payment eligibility, and attendance summaries.

## Needs Review

- Confirm the final treatment of private training sessions in calendar, because current source evidence is strongest for quest sessions.
- Confirm whether non-quest `CalendarEventSourceType` values such as `GUILD_QUEST` and `CLUB_EVENT` are only future placeholders and must remain out of MVP.
- Confirm final UI behavior for cancelled/completed quest sessions in athlete and coach calendars.
