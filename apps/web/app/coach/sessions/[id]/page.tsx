"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { RequireRole } from "../../../../components/auth";
import { CoachAppShell } from "../../../../components/shells";
import {
  Badge,
  Button,
  Card,
  ErrorState,
  LoadingSkeleton,
  LockedState,
  Modal,
  PageHeader,
  Textarea,
  Toast
} from "../../../../components/ui";
import {
  getSessionAttendance,
  getCoachSession,
  getCoachVerificationStatus,
  markSessionAttendance,
  type AttendanceStatus,
  type CoachAttendanceSession,
  updateCoachSessionStatus,
  type CoachTrainingSession,
  type CoachVerificationStatusResponse,
  type SessionStatus,
  type UpdateCoachSessionStatusPayload
} from "../../../../lib/auth-client";

type ManualSessionStatus = UpdateCoachSessionStatusPayload["status"];

type StatusAction = {
  label: string;
  status: ManualSessionStatus;
  title: string;
  description: string;
  tone?: "primary" | "secondary" | "danger";
};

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

const successMessages: Record<ManualSessionStatus, string> = {
  IN_PROGRESS: "جلسه شروع شد.",
  COMPLETED: "جلسه تکمیل شد.",
  CANCELLED: "جلسه لغو شد.",
  NO_SHOW: "عدم حضور ثبت شد."
};

const attendanceOptions: Array<{ value: AttendanceStatus; label: string }> = [
  { value: "PRESENT", label: "حاضر" },
  { value: "ABSENT", label: "غایب" },
  { value: "LATE", label: "دیرکرد" },
  { value: "CANCELLED", label: "لغو شده" },
  { value: "EXCUSED", label: "موجه" }
];

const attendanceTones: Record<
  AttendanceStatus,
  "neutral" | "success" | "warning" | "danger" | "accent"
> = {
  PRESENT: "success",
  ABSENT: "danger",
  LATE: "warning",
  CANCELLED: "neutral",
  EXCUSED: "accent"
};

export default function CoachSessionDetailPage() {
  return (
    <CoachAppShell maxWidth="mobile" title="جزئیات جلسه">
      <RequireRole allowedRoles={["COACH"]}>
        {({ accessToken }) => (
          <CoachSessionDetailContent accessToken={accessToken} />
        )}
      </RequireRole>
    </CoachAppShell>
  );
}

function CoachSessionDetailContent({ accessToken }: { accessToken: string }) {
  const params = useParams<{ id: string }>();
  const sessionId = params.id;
  const [verification, setVerification] =
    useState<CoachVerificationStatusResponse | null>(null);
  const [session, setSession] = useState<CoachTrainingSession | null>(null);
  const [attendance, setAttendance] = useState<CoachAttendanceSession | null>(
    null
  );
  const [error, setError] = useState("");
  const [attendanceError, setAttendanceError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isAttendanceLoading, setIsAttendanceLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [markingAttendanceStatus, setMarkingAttendanceStatus] =
    useState<AttendanceStatus | "">("");
  const [pendingAction, setPendingAction] = useState<StatusAction | null>(null);
  const [cancellationReason, setCancellationReason] = useState("");

  async function loadPage() {
    setIsLoading(true);
    setError("");
    setSuccess("");

    try {
      const verificationResult = await getCoachVerificationStatus(accessToken);
      setVerification(verificationResult);

      if (verificationResult.verification.status !== "APPROVED") {
        setSession(null);
        setAttendance(null);
        return;
      }

      const sessionResult = await getCoachSession(accessToken, sessionId);
      setSession(sessionResult);
      await loadAttendance(sessionResult.id);
    } catch (pageError) {
      setError(
        pageError instanceof Error
          ? readFriendlyError(pageError.message)
          : "جزئیات جلسه دریافت نشد."
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function loadAttendance(targetSessionId = sessionId) {
    setIsAttendanceLoading(true);
    setAttendanceError("");

    try {
      setAttendance(await getSessionAttendance(accessToken, targetSessionId));
    } catch (attendanceLoadError) {
      setAttendance(null);
      setAttendanceError(
        attendanceLoadError instanceof Error
          ? readAttendanceError(attendanceLoadError.message)
          : "وضعیت حضور دریافت نشد."
      );
    } finally {
      setIsAttendanceLoading(false);
    }
  }

  useEffect(() => {
    void loadPage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, sessionId]);

  const athleteName = useMemo(
    () => (session ? readAthleteName(session) : "جلسه"),
    [session]
  );
  const isApproved = verification?.verification.status === "APPROVED";

  function openAction(action: StatusAction) {
    setPendingAction(action);
    setCancellationReason("");
    setError("");
    setSuccess("");
  }

  async function submitAction() {
    if (!session || !pendingAction) {
      return;
    }

    setIsSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const updatedSession = await updateCoachSessionStatus(
        accessToken,
        session.id,
        {
          status: pendingAction.status,
          ...(pendingAction.status === "CANCELLED" &&
          cancellationReason.trim()
            ? { cancellationReason: cancellationReason.trim() }
            : {})
        }
      );
      setSession(updatedSession);
      setSuccess(successMessages[pendingAction.status]);
      setPendingAction(null);
      setCancellationReason("");
    } catch (statusError) {
      setError(
        statusError instanceof Error
          ? readStatusError(statusError.message)
          : "تغییر وضعیت انجام نشد. دوباره تلاش کن."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleAttendanceMark(status: AttendanceStatus) {
    if (!session) {
      return;
    }

    setMarkingAttendanceStatus(status);
    setAttendanceError("");
    setSuccess("");

    try {
      const updatedAttendance = await markSessionAttendance(
        accessToken,
        session.id,
        { status }
      );
      setAttendance(updatedAttendance);
      setSuccess("حضور ثبت شد.");
    } catch (attendanceSubmitError) {
      setAttendanceError(
        attendanceSubmitError instanceof Error
          ? readAttendanceError(attendanceSubmitError.message)
          : "ثبت حضور انجام نشد. دوباره تلاش کن."
      );
    } finally {
      setMarkingAttendanceStatus("");
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        kicker="جلسات"
        title={athleteName}
        description="جزئیات جلسه تمرینی و وضعیت آن."
        action={
          <div className="grid gap-1 text-left">
            {session?.relationship.id ? (
              <Link
                className="text-ql-body font-medium text-action"
                href={`/coach/athletes/${session.relationship.id}`}
              >
                پرونده ورزشکار
              </Link>
            ) : null}
            <Link
              className="text-ql-body font-medium text-secondary"
              href="/coach/sessions"
            >
              بازگشت
            </Link>
          </div>
        }
      />

      {success ? (
        <Toast description={success} title="ثبت شد" tone="success" />
      ) : null}

      {isLoading ? <SessionDetailLoadingState /> : null}

      {!isLoading && error && !session ? (
        <ErrorState
          action={<Button onClick={() => void loadPage()}>تلاش دوباره</Button>}
          description={error}
          title="خطا"
        />
      ) : null}

      {!isLoading && !error && verification && !isApproved ? (
        <VerificationLockedState verification={verification} />
      ) : null}

      {!isLoading && isApproved && session ? (
        <>
          {error ? <Toast description={error} title="خطا" tone="danger" /> : null}
          <SessionOverviewCard session={session} />
          <CoachNoteCard note={session.coachNote} />
          <AttendancePanel
            attendance={attendance}
            error={attendanceError}
            isLoading={isAttendanceLoading}
            markingStatus={markingAttendanceStatus}
            session={session}
            onMark={(status) => void handleAttendanceMark(status)}
            onRetry={() => void loadAttendance(session.id)}
          />
          <StatusActionsCard
            session={session}
            onActionSelect={openAction}
          />
          <PlaceholderCards />
        </>
      ) : null}

      <StatusConfirmationModal
        action={pendingAction}
        cancellationReason={cancellationReason}
        isSubmitting={isSubmitting}
        onCancel={() => setPendingAction(null)}
        onCancellationReasonChange={setCancellationReason}
        onConfirm={() => void submitAction()}
      />
    </div>
  );
}

function SessionOverviewCard({
  session
}: {
  session: CoachTrainingSession;
}) {
  const secondaryName =
    session.athlete.displayName || session.athlete.publicName || "";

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
        <InfoLine label="تاریخ" value={formatSessionDate(session.startsAt)} />
        <InfoLine
          dir="ltr"
          label="زمان"
          value={`${formatTime(session.startsAt)} - ${formatTime(session.endsAt)}`}
        />
        <InfoLine label="رابطه" value={session.relationship.localDisplayName} />
        <InfoLine label="نام ورزشکار" value={secondaryName || "ثبت نشده"} />
        <InfoLine dir="ltr" label="موبایل" value={session.relationship.phone} />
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

function AttendancePanel({
  attendance,
  error,
  isLoading,
  markingStatus,
  onMark,
  onRetry,
  session
}: {
  attendance: CoachAttendanceSession | null;
  error: string;
  isLoading: boolean;
  markingStatus: AttendanceStatus | "";
  onMark: (status: AttendanceStatus) => void;
  onRetry: () => void;
  session: CoachTrainingSession;
}) {
  const isLocked = !session.athlete.profileId;
  const currentStatus = attendance?.attendance?.status ?? null;

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-ql-card-title text-foreground">حضور ورزشکار</p>
          <p className="mt-1 text-ql-meta text-secondary">
            ثبت سریع وضعیت همین جلسه
          </p>
        </div>
        <Badge tone={currentStatus ? attendanceTones[currentStatus] : "neutral"}>
          {currentStatus ? readAttendanceLabel(currentStatus) : "ثبت نشده"}
        </Badge>
      </div>

      {isLocked ? (
        <p className="mt-3 rounded-control border border-border bg-surface-soft px-3 py-2 text-ql-body text-secondary">
          برای ثبت حضور، این جلسه باید به پروفایل ورزشکار متصل باشد.
        </p>
      ) : null}

      {error ? (
        <div className="mt-3 grid gap-2 rounded-control border border-danger/20 bg-danger/5 p-3">
          <p className="text-ql-body text-danger">{error}</p>
          <Button variant="secondary" onClick={onRetry}>
            تلاش دوباره
          </Button>
        </div>
      ) : null}

      {isLoading ? (
        <div className="mt-3">
          <LoadingSkeleton className="h-20 w-full" />
        </div>
      ) : null}

      {!isLoading && !isLocked ? (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {attendanceOptions.map((option) => {
            const isActive = currentStatus === option.value;
            const isMarking = markingStatus === option.value;

            return (
              <button
                className={[
                  "min-h-10 rounded-control border px-2 text-ql-meta font-semibold shadow-soft transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                  isActive
                    ? "border-action bg-action text-white"
                    : "border-border bg-white text-secondary"
                ].join(" ")}
                disabled={Boolean(markingStatus)}
                key={option.value}
                onClick={() => onMark(option.value)}
                type="button"
              >
                {isMarking ? "در حال ثبت..." : option.label}
              </button>
            );
          })}
        </div>
      ) : null}

      {currentStatus ? (
        <p className="mt-3 text-ql-meta text-muted">
          بعد از تکمیل جریان بازخورد، فرم نظر‌سنجی برای ورزشکار ارسال می‌شود.
        </p>
      ) : null}
    </Card>
  );
}

function StatusActionsCard({
  onActionSelect,
  session
}: {
  onActionSelect: (action: StatusAction) => void;
  session: CoachTrainingSession;
}) {
  const actions = readAllowedActions(session.status);

  return (
    <Card>
      <p className="text-ql-card-title text-foreground">تغییر وضعیت</p>
      {actions.length ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {actions.map((action) => (
            <Button
              key={action.status}
              variant={action.tone ?? "secondary"}
              onClick={() => onActionSelect(action)}
            >
              {action.label}
            </Button>
          ))}
        </div>
      ) : (
        <p className="mt-2 rounded-control border border-border bg-surface-soft px-3 py-2 text-ql-body text-secondary">
          این وضعیت نهایی است و قابل تغییر نیست.
        </p>
      )}
    </Card>
  );
}

function PlaceholderCards() {
  return (
    <section className="grid gap-3 sm:grid-cols-2">
      {["پرداخت", "پیام‌ها"].map((title) => (
        <Card className="bg-surface-soft" key={title}>
          <p className="text-ql-card-title text-foreground">{title}</p>
          <p className="mt-2 text-ql-body text-secondary">
            در مرحله بعد فعال می‌شود.
          </p>
        </Card>
      ))}
    </section>
  );
}

function StatusConfirmationModal({
  action,
  cancellationReason,
  isSubmitting,
  onCancel,
  onCancellationReasonChange,
  onConfirm
}: {
  action: StatusAction | null;
  cancellationReason: string;
  isSubmitting: boolean;
  onCancel: () => void;
  onCancellationReasonChange: (value: string) => void;
  onConfirm: () => void;
}) {
  const isCancellation = action?.status === "CANCELLED";

  return (
    <Modal
      description={action?.description}
      footer={
        <div className="grid grid-cols-2 gap-3">
          <Button disabled={isSubmitting} variant="secondary" onClick={onCancel}>
            انصراف
          </Button>
          <Button
            disabled={isSubmitting}
            variant={isCancellation ? "danger" : "primary"}
            onClick={onConfirm}
          >
            {isSubmitting ? "در حال ثبت..." : action?.label}
          </Button>
        </div>
      }
      open={Boolean(action)}
      title={action?.title}
    >
      {isCancellation ? (
        <label className="grid gap-2">
          <span className="text-ql-body font-medium text-foreground">
            دلیل لغو
          </span>
          <Textarea
            maxLength={500}
            value={cancellationReason}
            onChange={(event) =>
              onCancellationReasonChange(event.target.value)
            }
          />
          <span className="text-ql-meta text-muted">
            {cancellationReason.length}/500
          </span>
        </label>
      ) : null}
    </Modal>
  );
}

function VerificationLockedState({
  verification
}: {
  verification: CoachVerificationStatusResponse;
}) {
  return (
    <LockedState
      action={
        <Link
          className="inline-flex min-h-control w-full items-center justify-center rounded-control bg-action px-card text-ql-body font-semibold text-white"
          href="/coach/verification"
        >
          احراز هویت
        </Link>
      }
      description={
        verification.verification.reviewReason
          ? `دلیل بررسی: ${verification.verification.reviewReason}`
          : "برای مشاهده جزئیات جلسه، احراز هویت مربی باید تایید شده باشد."
      }
      title="جزئیات جلسه پس از تایید مربی فعال می‌شود."
    />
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

function readAllowedActions(status: SessionStatus): StatusAction[] {
  if (status === "SCHEDULED") {
    return [
      {
        label: "شروع جلسه",
        status: "IN_PROGRESS",
        title: "شروع جلسه",
        description:
          "این کار فقط وضعیت جلسه را تغییر می‌دهد و رکورد حضور، پرداخت یا شمارنده بسته ایجاد نمی‌کند."
      },
      {
        label: "لغو جلسه",
        status: "CANCELLED",
        title: "لغو جلسه",
        description:
          "این کار فقط وضعیت جلسه را تغییر می‌دهد و رکورد حضور، پرداخت یا شمارنده بسته ایجاد نمی‌کند.",
        tone: "danger"
      },
      {
        label: "ثبت عدم حضور",
        status: "NO_SHOW",
        title: "ثبت عدم حضور",
        description:
          "این کار فقط وضعیت جلسه را تغییر می‌دهد و رکورد حضور، پرداخت یا شمارنده بسته ایجاد نمی‌کند.",
        tone: "secondary"
      }
    ];
  }

  if (status === "IN_PROGRESS") {
    return [
      {
        label: "تکمیل جلسه",
        status: "COMPLETED",
        title: "تکمیل جلسه",
        description:
          "این کار فقط وضعیت جلسه را تغییر می‌دهد و رکورد حضور، پرداخت یا شمارنده بسته ایجاد نمی‌کند."
      },
      {
        label: "لغو جلسه",
        status: "CANCELLED",
        title: "لغو جلسه",
        description:
          "این کار فقط وضعیت جلسه را تغییر می‌دهد و رکورد حضور، پرداخت یا شمارنده بسته ایجاد نمی‌کند.",
        tone: "danger"
      }
    ];
  }

  return [];
}

function readAthleteName(session: CoachTrainingSession): string {
  return (
    session.athlete.displayName ||
    session.athlete.publicName ||
    session.relationship.localDisplayName ||
    "جلسه"
  );
}

function readAttendanceLabel(status: AttendanceStatus): string {
  return (
    attendanceOptions.find((option) => option.value === status)?.label ??
    "ثبت شده"
  );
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

function readStatusError(message: string): string {
  if (message.includes("transition") || message.includes("allowed")) {
    return "تغییر وضعیت این جلسه مجاز نیست.";
  }

  if (message.includes("Unauthorized")) {
    return "برای تغییر وضعیت دوباره وارد حساب شو.";
  }

  return "تغییر وضعیت انجام نشد. دوباره تلاش کن.";
}

function readAttendanceError(message: string): string {
  if (message.includes("Unauthorized")) {
    return "برای ثبت حضور دوباره وارد حساب شو.";
  }

  if (
    message.includes("Forbidden") ||
    message.includes("required") ||
    message.includes("verification")
  ) {
    return "دسترسی ثبت حضور برای این حساب فعال نیست.";
  }

  if (message.includes("not found")) {
    return "جلسه پیدا نشد یا به این حساب تعلق ندارد.";
  }

  if (message.includes("athlete profile")) {
    return "برای ثبت حضور، این جلسه باید به پروفایل ورزشکار متصل باشد.";
  }

  return "ثبت حضور انجام نشد. دوباره تلاش کن.";
}

