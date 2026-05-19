"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RequireRole } from "../../../components/auth";
import { AthleteAppShell } from "../../../components/shells";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  PageHeader
} from "../../../components/ui";
import {
  listAthleteSessions,
  type AthleteSessionsListResponse,
  type AthleteTrainingSession,
  type SessionStatus
} from "../../../lib/auth-client";

const statusOptions: Array<{ value: SessionStatus | ""; label: string }> = [
  { value: "", label: "همه" },
  { value: "SCHEDULED", label: "برنامه‌ریزی‌شده" },
  { value: "IN_PROGRESS", label: "در حال انجام" },
  { value: "COMPLETED", label: "تکمیل‌شده" },
  { value: "CANCELLED", label: "لغو‌شده" },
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

  return (
    <div className="flex flex-col gap-section">
      <PageHeader
        kicker="خانه ورزشکار"
        title="جلسات"
        description="جلسه‌هایی که مربی برایت ثبت کرده اینجا نمایش داده می‌شود."
        action={
          <Link className="text-ql-body font-medium text-secondary" href="/athlete/dashboard">
            خانه
          </Link>
        }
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

          {data?.items.length ? (
            <section className="grid gap-3">
              {data.items.map((session) => (
                <SessionCard key={session.id} session={session} />
              ))}
            </section>
          ) : (
            <EmptyState
              title="هنوز جلسه‌ای نداری"
              description="جلسه‌هایی که مربی برایت ثبت کند اینجا نمایش داده می‌شود."
            />
          )}
        </>
      ) : null}
    </div>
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
    <Card className="p-2">
      <div className="flex gap-2 overflow-x-auto" role="tablist">
        {statusOptions.map((option) => (
          <button
            aria-selected={activeStatus === option.value}
            className={[
              "min-h-10 shrink-0 rounded-control px-3 text-ql-meta font-semibold transition-colors",
              activeStatus === option.value
                ? "bg-action text-white"
                : "bg-surface-soft text-secondary"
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
    </Card>
  );
}

function SessionCard({ session }: { session: AthleteTrainingSession }) {
  const coachName = readCoachName(session);
  const warning = readRelationshipWarning(session);

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-ql-card-title text-foreground">{coachName}</p>
          <p className="mt-1 text-ql-body text-secondary">
            {session.sportDiscipline.nameFa}
          </p>
        </div>
        <Badge tone={statusTones[session.status]}>
          {statusLabels[session.status]}
        </Badge>
      </div>

      <div className="mt-4 rounded-control bg-surface-soft px-3 py-2">
        <p className="text-ql-body font-medium text-foreground">
          {formatSessionDate(session.startsAt)}
        </p>
        <p className="mt-1 text-ql-body text-secondary" dir="ltr">
          {formatTime(session.startsAt)} - {formatTime(session.endsAt)}
        </p>
      </div>

      {warning ? (
        <p className="mt-3 rounded-control border border-warning/30 bg-warning/10 px-3 py-2 text-ql-meta text-warning">
          {warning}
        </p>
      ) : null}

      {session.coachNote ? (
        <p className="mt-3 line-clamp-2 text-ql-body text-secondary">
          {session.coachNote}
        </p>
      ) : null}

      <div className="mt-4 flex justify-end">
        <Link
          className="inline-flex min-h-10 items-center justify-center rounded-control border border-border bg-surface px-3 text-ql-meta font-semibold text-foreground shadow-surface"
          href={`/athlete/sessions/${session.id}`}
        >
          مشاهده جزئیات
        </Link>
      </div>
    </Card>
  );
}

function SessionsLoadingState() {
  return (
    <div className="grid gap-3">
      <LoadingSkeleton className="h-14 w-full" />
      <LoadingSkeleton className="h-44 w-full" />
      <LoadingSkeleton className="h-44 w-full" />
    </div>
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

