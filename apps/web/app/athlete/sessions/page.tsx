"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RequireRole } from "../../../components/auth";
import { AthleteAppShell } from "../../../components/shells";
import {
  Badge,
  Button,
  Card,
  ErrorState,
  LoadingSkeleton
} from "../../../components/ui";
import {
  listAthleteSessions,
  type AthleteSessionsListResponse,
  type AthleteTrainingSession,
  type SessionStatus
} from "../../../lib/auth-client";

const statusOptions: Array<{ value: SessionStatus | ""; label: string }> = [
  { value: "", label: "همه" },
  { value: "SCHEDULED", label: "برنامه‌ریزی" },
  { value: "IN_PROGRESS", label: "در حال انجام" },
  { value: "COMPLETED", label: "تکمیل" },
  { value: "CANCELLED", label: "لغو" },
  { value: "NO_SHOW", label: "عدم حضور" }
];

const statusLabels: Record<SessionStatus, string> = {
  SCHEDULED: "برنامه‌ریزی‌شده",
  IN_PROGRESS: "در حال انجام",
  COMPLETED: "تکمیل‌شده",
  CANCELLED: "لغو‌شده",
  NO_SHOW: "عدم حضور"
};

const statusTones: Record<
  SessionStatus,
  "neutral" | "success" | "warning" | "danger" | "accent"
> = {
  SCHEDULED: "accent",
  IN_PROGRESS: "warning",
  COMPLETED: "success",
  CANCELLED: "danger",
  NO_SHOW: "danger"
};

const sessionVisualFallback = {
  athleteEmpty: {
    description:
      "وقتی مربی جلسه‌ای ثبت کند، برنامه تمرین و زمان‌بندی اینجا دیده می‌شود.",
    href: "/athlete/invites",
    label: "بررسی دعوت‌ها",
    title: "فعلا جلسه‌ای در برنامه نیست"
  },
  previewRows: [
    { label: "وضعیت", value: "آماده برنامه‌ریزی" },
    { label: "نمای تقویم", value: "این هفته" }
  ]
};

export default function AthleteSessionsPage() {
  return (
    <AthleteAppShell title="جلسات">
      <RequireRole allowedRoles={["ATHLETE"]}>
        {({ accessToken }) => (
          <AthleteSessionsContent accessToken={accessToken} />
        )}
      </RequireRole>
    </AthleteAppShell>
  );
}

function AthleteSessionsContent({ accessToken }: { accessToken: string }) {
  const [data, setData] = useState<AthleteSessionsListResponse | null>(null);
  const [statusFilter, setStatusFilter] = useState<SessionStatus | "">("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  async function loadSessions(nextStatus = statusFilter) {
    setIsLoading(true);
    setError("");

    try {
      setData(
        await listAthleteSessions(accessToken, {
          status: nextStatus,
          limit: 20
        })
      );
    } catch (sessionsError) {
      setError(
        sessionsError instanceof Error
          ? readFriendlyError(sessionsError.message)
          : "فهرست جلسات دریافت نشد."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadSessions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  async function handleStatusFilter(nextStatus: SessionStatus | "") {
    setStatusFilter(nextStatus);
    await loadSessions(nextStatus);
  }

  const featuredSession = data?.items[0] ?? null;
  const remainingSessions = data?.items.slice(1) ?? [];

  return (
    <div className="flex flex-col gap-3.5">
      <ScheduleHeader
        description="جلسه‌هایی که مربی برایت ثبت کرده"
        title="جلسات"
      />

      {isLoading ? <SessionsLoadingState /> : null}

      {!isLoading && error ? (
        <ErrorState
          action={<Button onClick={() => void loadSessions()}>تلاش دوباره</Button>}
          description={error}
          title="خطا"
        />
      ) : null}

      {!isLoading && !error ? (
        <>
          <StatusFilter
            activeStatus={statusFilter}
            onChange={(nextStatus) => void handleStatusFilter(nextStatus)}
          />

          {featuredSession ? (
            <section className="grid gap-3">
              <p className="px-1 text-ql-meta text-muted">
                {data?.total ?? 0} جلسه ثبت شده
              </p>
              <FeaturedSessionCard session={featuredSession} />
              {remainingSessions.map((session) => (
                <SessionCard key={session.id} session={session} />
              ))}
            </section>
          ) : (
            <EmptyScheduleCard />
          )}
        </>
      ) : null}
    </div>
  );
}

function ScheduleHeader({
  description,
  title
}: {
  description: string;
  title: string;
}) {
  return (
    <header className="flex items-start justify-between gap-3 pb-1 pt-2">
      <div>
        <p className="text-ql-meta font-semibold text-accent">برنامه تمرین</p>
        <h1 className="mt-1.5 font-heading text-ql-title text-foreground">{title}</h1>
        <p className="mt-1 text-ql-body text-secondary">{description}</p>
      </div>
      <Link className="inline-flex min-h-9 items-center rounded-control border border-border bg-white px-3 text-ql-meta font-semibold text-secondary shadow-soft" href="/athlete/dashboard">
        خانه
      </Link>
    </header>
  );
}

function EmptyScheduleCard() {
  return (
    <Card className="relative isolate overflow-hidden bg-white p-4">
      <div className="absolute left-4 top-4 -z-10 size-24 rounded-full bg-accent/10 blur-2xl" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-ql-card-title text-foreground">
            {sessionVisualFallback.athleteEmpty.title}
          </p>
          <p className="mt-1 text-ql-body text-secondary">
            {sessionVisualFallback.athleteEmpty.description}
          </p>
        </div>
        <span className="grid size-11 shrink-0 place-items-center rounded-control bg-priority text-white">
          <MiniCalendarIcon />
        </span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {sessionVisualFallback.previewRows.map((row) => (
          <div
            className="rounded-control border border-border/70 bg-surface-soft px-3 py-2"
            key={row.label}
          >
            <p className="text-ql-meta text-muted">{row.label}</p>
            <p className="mt-1 text-ql-body font-semibold text-foreground">
              {row.value}
            </p>
          </div>
        ))}
      </div>
      <Link
        className="mt-4 inline-flex min-h-10 w-full items-center justify-center rounded-control bg-action px-4 text-ql-meta font-semibold text-white shadow-soft"
        href={sessionVisualFallback.athleteEmpty.href}
      >
        {sessionVisualFallback.athleteEmpty.label}
      </Link>
    </Card>
  );
}

function StatusFilter({
  activeStatus,
  onChange
}: {
  activeStatus: SessionStatus | "";
  onChange: (status: SessionStatus | "") => void;
}) {
  return (
    <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist">
      {statusOptions.map((option) => (
        <button
          aria-selected={activeStatus === option.value}
          className={[
            "min-h-9 shrink-0 rounded-full border px-3 text-ql-meta font-semibold shadow-soft transition-colors",
            activeStatus === option.value
              ? "border-action bg-action text-white"
              : "border-border bg-white text-secondary"
          ].join(" ")}
          key={option.value || "all"}
          onClick={() => onChange(option.value)}
          role="tab"
          type="button"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function FeaturedSessionCard({ session }: { session: AthleteTrainingSession }) {
  const coachName = readCoachName(session);

  return (
    <Card className="relative isolate overflow-hidden border-priority/20 bg-priority p-5 text-white shadow-surface">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_18%_18%,rgba(16,169,154,0.28),transparent_30%),linear-gradient(145deg,#071426_0%,#0d2036_58%,#071426_100%)]" />
      <div className="absolute -bottom-14 -left-8 -z-10 size-40 rounded-full bg-white/8 blur-2xl" />
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-ql-meta text-white/70">جلسه بعدی</p>
          <h2 className="mt-3 font-heading text-xl font-bold">{coachName}</h2>
          <p className="mt-1 text-ql-body text-white/72">
            {session.sportDiscipline.nameFa}
          </p>
        </div>
        <Badge tone={statusTones[session.status]}>
          {statusLabels[session.status]}
        </Badge>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3 text-white">
        <div className="rounded-control bg-white/8 px-3 py-2">
          <p className="text-ql-meta text-white/60">تاریخ</p>
          <p className="mt-1 text-ql-card-title">{formatSessionDate(session.startsAt)}</p>
        </div>
        <div className="rounded-control bg-white/8 px-3 py-2">
          <p className="text-ql-meta text-white/60">ساعت</p>
          <p className="mt-1 text-ql-card-title" dir="ltr">
            {formatTime(session.startsAt)}
          </p>
        </div>
      </div>
      <Link
        className="mt-5 inline-flex min-h-10 items-center justify-center rounded-control bg-action px-4 text-ql-meta font-semibold text-white shadow-soft"
        href={`/athlete/sessions/${session.id}`}
      >
        مشاهده جزئیات
      </Link>
    </Card>
  );
}

function SessionCard({ session }: { session: AthleteTrainingSession }) {
  const coachName = readCoachName(session);
  const warning = readRelationshipWarning(session);

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-ql-card-title text-foreground">{coachName}</p>
          <p className="mt-1 text-ql-meta text-secondary">
            {session.sportDiscipline.nameFa}
          </p>
        </div>
        <Badge tone={statusTones[session.status]}>
          {statusLabels[session.status]}
        </Badge>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3 rounded-control border border-border/70 bg-surface-soft px-3 py-2">
        <p className="text-ql-body font-medium text-foreground">
          {formatSessionDate(session.startsAt)}
        </p>
        <p className="text-ql-body text-secondary" dir="ltr">
          {formatTime(session.startsAt)} - {formatTime(session.endsAt)}
        </p>
      </div>

      {warning ? (
        <p className="mt-3 rounded-control border border-warning/30 bg-warning/10 px-3 py-2 text-ql-meta text-warning">
          {warning}
        </p>
      ) : null}

      <div className="mt-3 flex justify-end">
        <Link
          className="inline-flex min-h-9 items-center justify-center rounded-control border border-border bg-white px-3 text-ql-meta font-semibold text-foreground shadow-soft"
          href={`/athlete/sessions/${session.id}`}
        >
          جزئیات
        </Link>
      </div>
    </Card>
  );
}

function SessionsLoadingState() {
  return (
    <div className="grid gap-3">
      <LoadingSkeleton className="h-9 w-full" />
      <LoadingSkeleton className="h-44 w-full" />
      <LoadingSkeleton className="h-28 w-full" />
    </div>
  );
}

function MiniCalendarIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-5"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        d="M8 2v4M16 2v4M4 9h16M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.9"
      />
    </svg>
  );
}

function readCoachName(session: AthleteTrainingSession): string {
  return session.coach.publicName || session.coach.displayName || "مربی";
}

function readRelationshipWarning(session: AthleteTrainingSession): string {
  if (session.relationship.accessStatus !== "ACTIVE") {
    return "دسترسی این رابطه فعال نیست.";
  }

  if (session.relationship.renewalStatus === "RENEWAL_REQUIRED") {
    return "این رابطه نیاز به تمدید دارد.";
  }

  if (session.relationship.renewalStatus === "ENDED") {
    return "دوره این رابطه پایان یافته است.";
  }

  return "";
}

function formatSessionDate(value: string): string {
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium"
  }).format(new Date(value));
}

function formatTime(value: string): string {
  return new Intl.DateTimeFormat("fa-IR", {
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

function readFriendlyError(message: string): string {
  if (message.includes("Unauthorized")) {
    return "برای مشاهده جلسات دوباره وارد حساب شو.";
  }

  return "فهرست جلسات دریافت نشد. دوباره تلاش کن.";
}
