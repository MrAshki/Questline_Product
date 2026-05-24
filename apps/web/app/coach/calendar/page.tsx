"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { useEffect, useMemo, useState } from "react";
import { RequireRole } from "../../../components/auth";
import { CoachAppShell } from "../../../components/shells";
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  PageHeader
} from "../../../components/ui";
import {
  listCoachCalendar,
  type CalendarEventStatus,
  type CoachCalendarItem,
  type CoachCalendarResponse,
  type QuestSessionAttendanceSummary
} from "../../../lib/auth-client";

const dayFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  weekday: "short"
});

const dayNumberFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  day: "numeric"
});

const fullDateFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  day: "numeric",
  month: "long",
  weekday: "long"
});

const compactDateFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  day: "numeric",
  month: "short"
});

const timeFormatter = new Intl.DateTimeFormat("fa-IR", {
  hour: "2-digit",
  minute: "2-digit"
});

const persianNumberFormatter = new Intl.NumberFormat("fa-IR", {
  maximumFractionDigits: 0
});

const timeRows = Array.from({ length: 18 }, (_, index) => index + 6);
const calendarStartsAtHour = 6;
const calendarEndsAtHour = 24;
const hourHeight = 64;
const dayColumnHeight = (calendarEndsAtHour - calendarStartsAtHour) * hourHeight;

const statusLabels: Record<CalendarEventStatus, string> = {
  SCHEDULED: "زمان‌بندی‌شده",
  IN_PROGRESS: "در حال برگزاری",
  COMPLETED: "پایان‌یافته",
  CANCELLED: "لغو شده"
};

const statusTones: Record<
  CalendarEventStatus,
  "neutral" | "accent" | "success" | "warning" | "danger"
> = {
  SCHEDULED: "accent",
  IN_PROGRESS: "warning",
  COMPLETED: "success",
  CANCELLED: "danger"
};

export default function CoachCalendarPage() {
  return (
    <CoachAppShell maxWidth="wide" title="تقویم">
      <RequireRole allowedRoles={["COACH"]}>
        {({ accessToken }) => <CoachCalendarContent accessToken={accessToken} />}
      </RequireRole>
    </CoachAppShell>
  );
}

function CoachCalendarContent({ accessToken }: { accessToken: string }) {
  const [weekStart, setWeekStart] = useState(() =>
    startOfSaturdayWeek(new Date())
  );
  const [selectedDayKey, setSelectedDayKey] = useState(() =>
    toDateKey(new Date())
  );
  const [calendar, setCalendar] = useState<CoachCalendarResponse | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, index) => addDays(weekStart, index)),
    [weekStart]
  );
  const selectedDay =
    weekDays.find((day) => toDateKey(day) === selectedDayKey) ?? weekDays[0];
  const selectedDayEvents = calendar
    ? readEventsForDay(calendar.items, selectedDay)
    : [];

  useEffect(() => {
    let isMounted = true;
    const rangeStart = startOfDay(weekStart);
    const rangeEnd = addDays(rangeStart, 7);

    async function loadCalendar() {
      setIsLoading(true);
      setError("");

      try {
        const result = await listCoachCalendar(accessToken, {
          from: rangeStart.toISOString(),
          to: rangeEnd.toISOString()
        });

        if (isMounted) {
          setCalendar(result);
        }
      } catch {
        if (isMounted) {
          setCalendar(null);
          setError("تقویم مربی بارگذاری نشد. دوباره تلاش کن.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void loadCalendar();

    return () => {
      isMounted = false;
    };
  }, [accessToken, weekStart]);

  function moveWeek(offset: number) {
    const nextWeekStart = addDays(weekStart, offset * 7);
    setWeekStart(nextWeekStart);
    setSelectedDayKey(toDateKey(nextWeekStart));
  }

  function moveToToday() {
    const today = new Date();
    setWeekStart(startOfSaturdayWeek(today));
    setSelectedDayKey(toDateKey(today));
  }

  return (
    <div className="flex flex-col gap-4 pb-4" dir="rtl">
      <PageHeader
        action={
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link
              className="inline-flex min-h-10 items-center justify-center rounded-control border border-border bg-surface px-3 text-ql-meta font-semibold text-foreground shadow-soft"
              href="/coach/quests"
            >
              مدیریت کوئست‌ها
            </Link>
            <Link
              className="inline-flex min-h-10 items-center justify-center rounded-control bg-action px-3 text-ql-meta font-semibold text-white shadow-soft"
              href="/coach/quests/new"
            >
              ساخت کوئست
            </Link>
          </div>
        }
        kicker="برنامه هفتگی"
        title="تقویم مربی"
      />

      <WeekToolbar
        onNext={() => moveWeek(1)}
        onPrevious={() => moveWeek(-1)}
        onToday={moveToToday}
        weekDays={weekDays}
      />

      {isLoading ? <CalendarLoadingState /> : null}

      {!isLoading && error ? (
        <ErrorState
          action={<Button onClick={moveToToday}>امروز</Button>}
          description={error}
          title="خطا"
        />
      ) : null}

      {!isLoading && !error && calendar ? (
        <>
          <MobileCalendar
            events={selectedDayEvents}
            onSelectDay={setSelectedDayKey}
            selectedDay={selectedDay}
            selectedDayKey={selectedDayKey}
            weekDays={weekDays}
          />
          <DesktopCalendar events={calendar.items} weekDays={weekDays} />
        </>
      ) : null}
    </div>
  );
}

function WeekToolbar({
  onNext,
  onPrevious,
  onToday,
  weekDays
}: {
  onNext: () => void;
  onPrevious: () => void;
  onToday: () => void;
  weekDays: Date[];
}) {
  return (
    <div className="flex flex-col gap-3 rounded-card border border-border/80 bg-surface p-3 shadow-soft sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-ql-meta text-muted">بازه هفته</p>
        <p className="mt-1 text-ql-card-title text-foreground">
          {formatWeekRange(weekDays)}
        </p>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:flex">
        <Button size="sm" variant="secondary" onClick={onPrevious}>
          هفته قبل
        </Button>
        <Button size="sm" variant="primary" onClick={onToday}>
          امروز
        </Button>
        <Button size="sm" variant="secondary" onClick={onNext}>
          هفته بعد
        </Button>
      </div>
    </div>
  );
}

function MobileCalendar({
  events,
  onSelectDay,
  selectedDay,
  selectedDayKey,
  weekDays
}: {
  events: CoachCalendarItem[];
  onSelectDay: (dayKey: string) => void;
  selectedDay: Date;
  selectedDayKey: string;
  weekDays: Date[];
}) {
  return (
    <section className="grid gap-3 md:hidden">
      <div className="-mx-4 overflow-x-auto px-4 pb-1">
        <div className="flex min-w-max gap-2">
          {weekDays.map((day) => {
            const dayKey = toDateKey(day);
            const isSelected = dayKey === selectedDayKey;

            return (
              <button
                aria-pressed={isSelected}
                className={[
                  "grid min-h-[4.5rem] w-[4.6rem] shrink-0 place-items-center rounded-card border px-2 py-2 text-center shadow-soft transition-colors",
                  isSelected
                    ? "border-action bg-action text-white"
                    : "border-border bg-surface text-secondary"
                ].join(" ")}
                key={dayKey}
                onClick={() => onSelectDay(dayKey)}
                type="button"
              >
                <span className="text-ql-meta font-semibold">
                  {dayFormatter.format(day)}
                </span>
                <span className="font-heading text-lg font-bold">
                  {dayNumberFormatter.format(day)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 px-1">
        <h2 className="text-ql-card-title text-foreground">
          {fullDateFormatter.format(selectedDay)}
        </h2>
        <Badge tone="neutral">{toPersianNumber(events.length)} جلسه</Badge>
      </div>

      {events.length ? (
        <div className="grid gap-3">
          {events.map((event) => (
            <CalendarEventCard event={event} key={event.eventId} />
          ))}
        </div>
      ) : (
        <EmptyState title="برای این روز جلسه‌ای ثبت نشده است." />
      )}
    </section>
  );
}

function DesktopCalendar({
  events,
  weekDays
}: {
  events: CoachCalendarItem[];
  weekDays: Date[];
}) {
  return (
    <section className="hidden overflow-x-auto md:block">
      <div className="min-w-[900px] overflow-hidden rounded-card border border-border bg-surface shadow-surface">
        <div className="grid grid-cols-[3.75rem_repeat(7,minmax(0,1fr))] border-b border-border/80 bg-surface-soft">
          <div className="border-l border-border/70 p-2 text-center text-ql-meta text-muted">
            ساعت
          </div>
          {weekDays.map((day) => (
            <div
              className="border-l border-border/70 px-2 py-3 text-center last:border-l-0"
              key={toDateKey(day)}
            >
              <p className="text-ql-meta font-semibold text-secondary">
                {dayFormatter.format(day)}
              </p>
              <p className="mt-1 text-ql-card-title text-foreground">
                {compactDateFormatter.format(day)}
              </p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-[3.75rem_repeat(7,minmax(0,1fr))]">
          <div className="relative border-l border-border/70 bg-surface-soft">
            {timeRows.map((hour) => (
              <span
                className="absolute inset-x-0 -translate-y-2 text-center text-[11px] font-semibold text-muted"
                key={hour}
                style={{ top: `${(hour - calendarStartsAtHour) * hourHeight}px` }}
              >
                {toPersianNumber(hour)}:۰۰
              </span>
            ))}
          </div>
          {weekDays.map((day) => (
            <DesktopDayColumn
              day={day}
              events={readEventsForDay(events, day)}
              key={toDateKey(day)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function DesktopDayColumn({
  day,
  events
}: {
  day: Date;
  events: CoachCalendarItem[];
}) {
  return (
    <div
      className="relative border-l border-border/70 bg-white last:border-l-0"
      style={{ height: `${dayColumnHeight}px` }}
    >
      {timeRows.map((hour) => (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 border-t border-border/55"
          key={hour}
          style={{ top: `${(hour - calendarStartsAtHour) * hourHeight}px` }}
        />
      ))}

      {events.map((event) => {
        const placement = readEventPlacement(event, day);

        if (!placement) {
          return null;
        }

        return (
          <CalendarEventCard
            compact
            event={event}
            key={event.eventId}
            style={{
              minHeight: `${placement.height}px`,
              top: `${placement.top}px`
            }}
          />
        );
      })}
    </div>
  );
}

function CalendarEventCard({
  compact = false,
  event,
  style
}: {
  compact?: boolean;
  event: CoachCalendarItem;
  style?: CSSProperties;
}) {
  const content = (
    <div
      className={[
        "rounded-card border border-accent/20 bg-accent/5 p-3 text-right shadow-soft transition-colors hover:border-action",
        compact ? "absolute inset-x-1 overflow-hidden" : "bg-surface"
      ].join(" ")}
      style={style}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-ql-meta font-semibold text-accent">
            {formatTimeRange(event)}
          </p>
          <h3 className="mt-1 line-clamp-2 text-ql-card-title text-foreground">
            {event.title}
          </h3>
        </div>
        <Badge className="shrink-0" tone={statusTones[event.status]}>
          {statusLabels[event.status]}
        </Badge>
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        <Badge tone="neutral">
          {event.participantCount === null
            ? "بدون شرکت‌کننده"
            : `${toPersianNumber(event.participantCount)} نفر`}
        </Badge>
        {event.attendanceSummary ? (
          <Badge tone={event.attendanceSummary.isComplete ? "success" : "warning"}>
            {formatAttendanceSummary(event.attendanceSummary)}
          </Badge>
        ) : null}
      </div>

      {readLocation(event) ? (
        <p className="mt-2 line-clamp-1 text-ql-meta text-secondary">
          {readLocation(event)}
        </p>
      ) : null}
    </div>
  );

  if (event.routeTarget.href && event.routeTarget.href !== "#") {
    return (
      <Link href={event.routeTarget.href} className={compact ? "contents" : ""}>
        {content}
      </Link>
    );
  }

  return content;
}

function CalendarLoadingState() {
  return (
    <div className="grid gap-3">
      <LoadingSkeleton className="h-20 w-full" />
      <LoadingSkeleton className="h-[26rem] w-full" />
    </div>
  );
}

function readEventsForDay(events: CoachCalendarItem[], day: Date) {
  const dayStart = startOfDay(day);
  const dayEnd = addDays(dayStart, 1);

  return events
    .filter((event) => {
      const startsAt = new Date(event.startsAt);
      const endsAt = new Date(event.endsAt);

      return startsAt < dayEnd && endsAt > dayStart;
    })
    .sort(
      (first, second) =>
        new Date(first.startsAt).getTime() - new Date(second.startsAt).getTime()
    );
}

function readEventPlacement(event: CoachCalendarItem, day: Date) {
  const dayStart = startOfDay(day);
  const startsAt = new Date(event.startsAt);
  const endsAt = new Date(event.endsAt);
  const eventStartMinutes = Math.floor(
    (startsAt.getTime() - dayStart.getTime()) / 60000
  );
  const eventEndMinutes = Math.ceil(
    (endsAt.getTime() - dayStart.getTime()) / 60000
  );
  const visibleStartMinutes = Math.max(
    eventStartMinutes,
    calendarStartsAtHour * 60
  );
  const visibleEndMinutes = Math.min(eventEndMinutes, calendarEndsAtHour * 60);

  if (visibleEndMinutes <= visibleStartMinutes) {
    return null;
  }

  const top =
    ((visibleStartMinutes - calendarStartsAtHour * 60) / 60) * hourHeight;
  const rawHeight =
    ((visibleEndMinutes - visibleStartMinutes) / 60) * hourHeight;

  return {
    top: Math.max(0, top),
    height: Math.max(44, rawHeight)
  };
}

function readLocation(event: CoachCalendarItem) {
  return event.locationText || event.addressText || "";
}

function formatTimeRange(event: CoachCalendarItem) {
  return `${timeFormatter.format(new Date(event.startsAt))} - ${timeFormatter.format(
    new Date(event.endsAt)
  )}`;
}

function formatAttendanceSummary(summary: QuestSessionAttendanceSummary) {
  return `حضور ${toPersianNumber(summary.marked)} از ${toPersianNumber(
    summary.total
  )}`;
}

function formatWeekRange(weekDays: Date[]) {
  const firstDay = weekDays[0];
  const lastDay = weekDays[weekDays.length - 1];

  return `${compactDateFormatter.format(firstDay)} تا ${compactDateFormatter.format(
    lastDay
  )}`;
}

function startOfSaturdayWeek(date: Date) {
  const start = startOfDay(date);
  const daysSinceSaturday = (start.getDay() + 1) % 7;

  return addDays(start, -daysSinceSaturday);
}

function startOfDay(date: Date) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    0,
    0,
    0,
    0
  );
}

function addDays(date: Date, days: number) {
  const nextDate = new Date(date);
  nextDate.setDate(nextDate.getDate() + days);

  return nextDate;
}

function toDateKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${date.getFullYear()}-${month}-${day}`;
}

function toPersianNumber(value: number) {
  return persianNumberFormatter.format(value);
}
