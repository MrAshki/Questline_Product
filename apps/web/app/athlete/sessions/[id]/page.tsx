"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { RequireRole } from "../../../../components/auth";
import { AthleteAppShell } from "../../../../components/shells";
import {
  Badge,
  Button,
  Card,
  ErrorState,
  LoadingSkeleton,
  PageHeader
} from "../../../../components/ui";
import {
  getAthleteSession,
  type AthleteTrainingSession,
  type SessionStatus
} from "../../../../lib/auth-client";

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

const relationshipStatusLabels: Record<string, string> = {
  ACTIVE: "فعال",
  PAUSED: "متوقف",
  ENDED: "پایان یافته",
  CANCELLED: "لغو شده",
  INVITED: "دعوت شده",
  PENDING_ACCEPTANCE: "در انتظار پاسخ",
  PENDING_SETUP: "در انتظار تکمیل اطلاعات",
  REJECTED: "رد شده",
  DRAFT: "پیش‌نویس"
};

const accessStatusLabels: Record<string, string> = {
  ACTIVE: "فعال",
  LIMITED: "محدود",
  ENDED: "پایان یافته"
};

const renewalStatusLabels: Record<string, string> = {
  ACTIVE: "فعال",
  NEAR_END: "نزدیک پایان",
  RENEWAL_REQUIRED: "نیازمند تمدید",
  ENDED: "پایان یافته"
};

export default function AthleteSessionDetailPage() {
  return (
    <AthleteAppShell maxWidth="mobile" title="جزئیات جلسه">
      <RequireRole allowedRoles={["ATHLETE"]}>
        {({ accessToken }) => (
          <AthleteSessionDetailContent accessToken={accessToken} />
        )}
      </RequireRole>
    </AthleteAppShell>
  );
}

function AthleteSessionDetailContent({ accessToken }: { accessToken: string }) {
  const params = useParams<{ id: string }>();
  const sessionId = params.id;
  const [session, setSession] = useState<AthleteTrainingSession | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  async function loadSession() {
    setIsLoading(true);
    setError("");

    try {
      setSession(await getAthleteSession(accessToken, sessionId));
    } catch (sessionError) {
      setError(
        sessionError instanceof Error
          ? readFriendlyError(sessionError.message)
          : "جزئیات جلسه دریافت نشد."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, sessionId]);

  const coachName = useMemo(
    () => (session ? readCoachName(session) : "جلسه"),
    [session]
  );

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        kicker="جلسات"
        title={coachName}
        description="جزئیات جلسه تمرینی و وضعیت آن."
        action={
          <Link
            className="text-ql-body font-medium text-secondary"
            href="/athlete/sessions"
          >
            بازگشت
          </Link>
        }
      />

      {isLoading ? <SessionDetailLoadingState /> : null}

      {!isLoading && error ? (
        <ErrorState
          action={<Button onClick={() => void loadSession()}>تلاش دوباره</Button>}
          description={error}
          title="خطا"
        />
      ) : null}

      {!isLoading && !error && session ? (
        <>
          <SessionOverviewCard session={session} />
          <CoachNoteCard note={session.coachNote} />
          <Card className="bg-surface-soft">
            <p className="text-ql-card-title text-foreground">حضور و غیاب</p>
            <p className="mt-2 text-ql-body text-secondary">
              حضور و غیاب در مرحله بعد فعال می‌شود.
            </p>
          </Card>
        </>
      ) : null}
    </div>
  );
}

function SessionOverviewCard({
  session
}: {
  session: AthleteTrainingSession;
}) {
  return (
    <Card className="border-priority/10 bg-priority text-white shadow-surface">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-ql-card-title text-white">نمای کلی جلسه</p>
          <p className="mt-1 text-ql-body text-white/70">
            {session.sportDiscipline.nameFa}
          </p>
        </div>
        <Badge tone={statusTones[session.status]}>
          {statusLabels[session.status]}
        </Badge>
      </div>

      <div className="mt-4 grid gap-3">
        <InfoLine label="مربی" value={readCoachName(session)} />
        <InfoLine label="تاریخ" value={formatSessionDate(session.startsAt)} />
        <InfoLine
          dir="ltr"
          label="زمان"
          value={`${formatTime(session.startsAt)} - ${formatTime(session.endsAt)}`}
        />
        <InfoLine
          label="وضعیت رابطه"
          value={readMappedLabel(
            relationshipStatusLabels,
            session.relationship.status
          )}
        />
        <InfoLine
          label="دسترسی"
          value={readMappedLabel(accessStatusLabels, session.relationship.accessStatus)}
        />
        <InfoLine
          label="تمدید"
          value={readMappedLabel(renewalStatusLabels, session.relationship.renewalStatus)}
        />
      </div>
    </Card>
  );
}

function CoachNoteCard({ note }: { note: string | null }) {
  return (
    <Card>
      <p className="text-ql-card-title text-foreground">یادداشت مربی</p>
      <p className="mt-2 whitespace-pre-line text-ql-body text-secondary">
        {note || "یادداشتی ثبت نشده است."}
      </p>
    </Card>
  );
}

function SessionDetailLoadingState() {
  return (
    <div className="grid gap-3">
      <LoadingSkeleton />
      <LoadingSkeleton className="h-40 w-full" />
      <LoadingSkeleton className="h-28 w-full" />
    </div>
  );
}

function InfoLine({
  dir,
  label,
  value
}: {
  dir?: "ltr" | "rtl";
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-2 last:border-b-0 last:pb-0">
      <span className="text-ql-meta text-white/60">{label}</span>
      <span className="text-left text-ql-body font-medium text-white" dir={dir}>
        {value}
      </span>
    </div>
  );
}

function readCoachName(session: AthleteTrainingSession): string {
  return session.coach.publicName || session.coach.displayName || "مربی";
}

function readMappedLabel(labels: Record<string, string>, value: string): string {
  return labels[value] ?? "نامشخص";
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
    return "برای مشاهده جلسه دوباره وارد حساب شو.";
  }

  if (message.includes("not found")) {
    return "جلسه پیدا نشد یا به این حساب تعلق ندارد.";
  }

  return "جزئیات جلسه دریافت نشد. دوباره تلاش کن.";
}

