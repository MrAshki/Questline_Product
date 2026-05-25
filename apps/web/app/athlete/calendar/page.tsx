"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { useEffect, useMemo, useState } from "react";
import { RequireRole } from "../../../components/auth";
import { AthleteAppShell } from "../../../components/shells";
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  PageHeader
} from "../../../components/ui";
import {
  listAthleteCalendar,
  type AthleteCalendarItem,
  type AthleteCalendarResponse,
  type AttendanceStatus,
  type CalendarEventStatus,
  type QuestParticipantPaymentStatus,
  type QuestParticipantStatus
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
const hourHeight = 56;
const dayColumnHeight = (calendarEndsAtHour - calendarStartsAtHour) * hourHeight;

const calendarStatusLabels: Record<CalendarEventStatus, string> = {
  SCHEDULED: "زمان‌بندی‌شده",
  IN_PROGRESS: "در حال برگزاری",
  COMPLETED: "پایان‌یافته",
  CANCELLED: "لغو شده"
};

const calendarStatusTones: Record<
  CalendarEventStatus,
  "neutral" | "accent" | "success" | "warning" | "danger"
> = {
  SCHEDULED: "accent",
  IN_PROGRESS: "warning",
  COMPLETED: "success",
  CANCELLED: "danger"
};

const participantStatusLabels: Record<QuestParticipantStatus, string> = {
  ACTIVE: "فعال",
  INVITED: "دعوت شده",
  PENDING_PAYMENT: "نیاز به پرداخت",
  PAUSED: "متوقف شده",
  COMPLETED: "پایان‌یافته",
  CANCELLED: "لغو شده",
  REJECTED: "رد شده"
};

const participantStatusTones: Record<
  QuestParticipantStatus,
  "neutral" | "accent" | "success" | "warning" | "danger"
> = {
  ACTIVE: "success",
  INVITED: "accent",
  PENDING_PAYMENT: "warning",
  PAUSED: "neutral",
  COMPLETED: "success",
  CANCELLED: "danger",
  REJECTED: "danger"
};

const paymentStatusLabels: Record<QuestParticipantPaymentStatus, string> = {
  WAIVED: "رایگان / بدون پرداخت",
  PAID: "پرداخت شده",
  PENDING: "در انتظار پرداخت",
  CANCELLED: "لغو شده"
};

const paymentStatusTones: Record<
  QuestParticipantPaymentStatus,
  "neutral" | "accent" | "success" | "warning" | "danger"
> = {
  WAIVED: "success",
  PAID: "success",
  PENDING: "warning",
  CANCELLED: "danger"
};

const attendanceStatusLabels: Record<AttendanceStatus, string> = {
  PRESENT: "حاضر",
  ABSENT: "غایب",
  LATE: "تأخیر",
  EXCUSED: "هماهنگ‌شده",
  CANCELLED: "لغو شده"
};

const attendanceStatusTones: Record<
  AttendanceStatus,
  "neutral" | "accent" | "success" | "warning" | "danger"
> = {
  PRESENT: "success",
  ABSENT: "danger",
  LATE: "warning",
  EXCUSED: "accent",
  CANCELLED: "danger"
};

export default function AthleteCalendarPage() {
  return (
    <AthleteAppShell maxWidth="wide" title="تقویم">
      <RequireRole allowedRoles={["ATHLETE"]}>
        {({ accessToken }) => (
          <AthleteCalendarContent accessToken={accessToken} />
        )}
      </RequireRole>
    </AthleteAppShell>
  );
}

function AthleteCalendarContent({ accessToken }: { accessToken: string }) {
  const [weekStart, setWeekStart] = useState(() =>
    startOfSaturdayWeek(new Date())
  );
  const [selectedDayKey, setSelectedDayKey] = useState(() =>
    toDateKey(new Date())
  );
  const [calendar, setCalendar] = useState<AthleteCalendarResponse | null>(
    null
  );
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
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
        const result = await listAthleteCalendar(accessToken, {
          from: rangeStart.toISOString(),
          to: rangeEnd.toISOString()
        });

        if (isMounted) {
          setCalendar(result);
        }
      } catch {
        if (isMounted) {
          setCalendar(null);
          setError("تقویم ورزشکار بارگذاری نشد. دوباره تلاش کن.");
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
  }, [accessToken, reloadKey, weekStart]);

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
        description="جلسه‌های کوئست پیش رو را در برنامه هفتگی خود ببین."
        kicker="برنامه تمرین"
        title="تقویم من"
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
          action={
            <Button onClick={() => setReloadKey((current) => current + 1)}>
              تلاش دوباره
            </Button>
          }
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
  events: AthleteCalendarItem[];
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
                  "grid min-h-[4.75rem] w-[4.65rem] shrink-0 place-items-center rounded-card border px-2 py-2 text-center shadow-soft transition-colors",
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
        <div className="relative grid gap-3 pr-4">
          <span
            aria-hidden="true"
            className="absolute right-1 top-2 h-[calc(100%-1rem)] border-r border-border"
          />
          {events.map((event) => (
            <div className="relative" key={event.eventId}>
              <span
                aria-hidden="true"
                className="absolute -right-[1.05rem] top-5 size-2.5 rounded-full bg-accent ring-4 ring-background"
              />
              <CalendarEventCard event={event} />
            </div>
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
  events: AthleteCalendarItem[];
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
  events: AthleteCalendarItem[];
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
  event: AthleteCalendarItem;
  style?: CSSProperties;
}) {
  const coachName = event.coach?.displayName ?? "";
  const location = readLocation(event);
  const participantStatus = event.myParticipant?.status;
  const historyMessage = readParticipantHistoryMessage(participantStatus);
  const canNavigate =
    Boolean(event.routeTarget.href) &&
    event.routeTarget.href !== "#" &&
    !historyMessage;
  const content = (
    <div
      className={[
        "rounded-card border border-accent/20 bg-white p-3 text-right shadow-soft transition-colors",
        canNavigate ? "hover:border-action" : "",
        compact ? "absolute inset-x-1 overflow-hidden" : ""
      ].join(" ")}
      style={style}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-ql-meta font-semibold text-accent" dir="ltr">
            {formatTimeRange(event)}
          </p>
          <h3 className="mt-1 line-clamp-2 text-ql-card-title text-foreground">
            {event.title}
          </h3>
        </div>
        <Badge className="shrink-0" tone={calendarStatusTones[event.status]}>
          {calendarStatusLabels[event.status]}
        </Badge>
      </div>

      {coachName ? (
        <p className="mt-1 line-clamp-1 text-ql-meta text-secondary">
          {coachName}
        </p>
      ) : null}

      <div className="mt-2 flex flex-wrap gap-1.5">
        {event.myParticipant ? (
          <Badge tone={participantStatusTones[event.myParticipant.status]}>
            {participantStatusLabels[event.myParticipant.status]}
          </Badge>
        ) : null}
        {event.myParticipant ? (
          <Badge tone={paymentStatusTones[event.myParticipant.paymentStatus]}>
            {paymentStatusLabels[event.myParticipant.paymentStatus]}
          </Badge>
        ) : null}
        {event.myAttendance ? (
          <Badge tone={attendanceStatusTones[event.myAttendance.status]}>
            {attendanceStatusLabels[event.myAttendance.status]}
          </Badge>
        ) : null}
      </div>

      {location ? (
        <p className="mt-2 line-clamp-1 text-ql-meta text-secondary">
          {location}
        </p>
      ) : null}

      {historyMessage ? (
        <p className="mt-2 line-clamp-2 text-ql-meta text-muted">
          {historyMessage}
        </p>
      ) : null}
    </div>
  );

  if (canNavigate) {
    return (
      <Link href={event.routeTarget.href} className={compact ? "contents" : ""}>
        {content}
      </Link>
    );
  }

  return content;
}

function readParticipantHistoryMessage(
  status: QuestParticipantStatus | undefined
) {
  if (status === "CANCELLED") {
    return "این کوئست یا حضور شما لغو شده است.";
  }

  if (status === "REJECTED") {
    return "درخواست شما برای این کوئست رد شده است.";
  }

  return "";
}

function CalendarLoadingState() {
  return (
    <div className="grid gap-3">
      <LoadingSkeleton className="h-20 w-full" />
      <LoadingSkeleton className="h-28 w-full md:hidden" />
      <LoadingSkeleton className="hidden h-[28rem] w-full md:block" />
    </div>
  );
}

function readEventsForDay(events: AthleteCalendarItem[], day: Date) {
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

function readEventPlacement(event: AthleteCalendarItem, day: Date) {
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
    height: Math.max(58, rawHeight)
  };
}

function readLocation(event: AthleteCalendarItem) {
  return event.locationText || event.addressText || "";
}

function formatTimeRange(event: AthleteCalendarItem) {
  return `${timeFormatter.format(new Date(event.startsAt))} - ${timeFormatter.format(
    new Date(event.endsAt)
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
