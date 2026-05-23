"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { RequireRole } from "../../../../../../components/auth";
import { CoachAppShell } from "../../../../../../components/shells";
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
} from "../../../../../../components/ui";
import {
  getCoachQuest,
  getCoachQuestSession,
  getCoachVerificationStatus,
  getSessionAttendance,
  markSessionAttendance,
  type AttendanceStatus,
  type CoachAttendanceSession,
  type CoachQuest,
  type CoachQuestSession,
  type CoachVerificationStatusResponse,
  type SessionStatus,
  updateCoachQuestSessionStatus
} from "../../../../../../lib/auth-client";

type AttendanceSelection = Extract<
  AttendanceStatus,
  "PRESENT" | "ABSENT" | "EXCUSED"
>;

const sessionStatusLabels: Record<SessionStatus, string> = {
  SCHEDULED: "برنامه‌ریزی‌شده",
  IN_PROGRESS: "در حال انجام",
  COMPLETED: "تکمیل‌شده",
  CANCELLED: "لغو‌شده",
  NO_SHOW: "عدم حضور"
};

const sessionStatusTones: Record<
  SessionStatus,
  "neutral" | "success" | "warning" | "danger" | "accent"
> = {
  SCHEDULED: "accent",
  IN_PROGRESS: "warning",
  COMPLETED: "success",
  CANCELLED: "danger",
  NO_SHOW: "danger"
};

const attendanceOptions: Array<{
  value: AttendanceSelection;
  label: string;
  marker: string;
}> = [
  { value: "PRESENT", label: "حاضر", marker: "✓" },
  { value: "ABSENT", label: "غایب", marker: "×" },
  { value: "EXCUSED", label: "هماهنگ‌شده", marker: "!" }
];

const attendanceLabels: Record<AttendanceStatus, string> = {
  PRESENT: "حاضر",
  ABSENT: "غایب",
  LATE: "دیرکرد",
  CANCELLED: "لغو شده",
  EXCUSED: "هماهنگ‌شده"
};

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

export default function CoachQuestSessionDetailPage() {
  return (
    <CoachAppShell maxWidth="mobile" title="جزئیات این جلسه">
      <RequireRole allowedRoles={["COACH"]}>
        {({ accessToken }) => (
          <CoachQuestSessionDetailContent accessToken={accessToken} />
        )}
      </RequireRole>
    </CoachAppShell>
  );
}

function CoachQuestSessionDetailContent({
  accessToken
}: {
  accessToken: string;
}) {
  const params = useParams<{ id: string; sessionId: string }>();
  const router = useRouter();
  const questId = params.id;
  const sessionId = params.sessionId;
  const [verification, setVerification] =
    useState<CoachVerificationStatusResponse | null>(null);
  const [quest, setQuest] = useState<CoachQuest | null>(null);
  const [session, setSession] = useState<CoachQuestSession | null>(null);
  const [attendance, setAttendance] = useState<CoachAttendanceSession | null>(
    null
  );
  const [attendanceSelection, setAttendanceSelection] =
    useState<AttendanceSelection | "">("");
  const [submittedAttendanceStatus, setSubmittedAttendanceStatus] =
    useState<AttendanceSelection | "">("");
  const [coordinatedAbsenceNote, setCoordinatedAbsenceNote] = useState("");
  const [error, setError] = useState("");
  const [attendanceError, setAttendanceError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isStatusSubmitting, setIsStatusSubmitting] = useState(false);
  const [isAttendanceSubmitting, setIsAttendanceSubmitting] = useState(false);
  const [isCancelSessionConfirmOpen, setIsCancelSessionConfirmOpen] =
    useState(false);
  const [isExcusedModalOpen, setIsExcusedModalOpen] = useState(false);

  async function loadPage() {
    setIsLoading(true);
    setError("");
    setAttendanceError("");
    setSuccess("");

    try {
      const verificationResult = await getCoachVerificationStatus(accessToken);
      setVerification(verificationResult);

      if (verificationResult.verification.status !== "APPROVED") {
        setQuest(null);
        setSession(null);
        setAttendance(null);
        return;
      }

      const [questResult, sessionResult] = await Promise.all([
        getCoachQuest(accessToken, questId),
        getCoachQuestSession(accessToken, questId, sessionId)
      ]);

      setQuest(questResult);
      setSession(sessionResult);

      try {
        const attendanceResult = await getSessionAttendance(accessToken, sessionId);
        setAttendance(attendanceResult);
        setAttendanceSelection(
          readSelectableAttendanceStatus(attendanceResult.attendance?.status)
        );
        setSubmittedAttendanceStatus(
          readSelectableAttendanceStatus(attendanceResult.attendance?.status)
        );
      } catch (attendanceLoadError) {
        setAttendance(null);
        setSubmittedAttendanceStatus("");
        setAttendanceError(
          attendanceLoadError instanceof Error
            ? readAttendanceError(attendanceLoadError.message)
            : "وضعیت حضور و غیاب دریافت نشد."
        );
      }
    } catch (pageError) {
      setError(
        pageError instanceof Error
          ? readFriendlyError(pageError.message)
          : "جزئیات این جلسه دریافت نشد."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadPage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, questId, sessionId]);

  useEffect(() => {
    if (!success) {
      return;
    }

    const timeoutId = window.setTimeout(() => setSuccess(""), 5000);

    return () => window.clearTimeout(timeoutId);
  }, [success]);

  const isApproved = verification?.verification.status === "APPROVED";
  const isAttendanceEditable = session?.status === "IN_PROGRESS";
  const isSessionClosed =
    session?.status === "COMPLETED" ||
    session?.status === "CANCELLED" ||
    session?.status === "NO_SHOW";

  async function handleStartSession() {
    if (!session || !quest || session.status !== "SCHEDULED") {
      return;
    }

    setIsStatusSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const updatedSession = await updateCoachQuestSessionStatus(
        accessToken,
        quest.id,
        session.id,
        { status: "IN_PROGRESS" }
      );
      setSession(updatedSession);
      setSuccess("جلسه شروع شد.");
    } catch (statusError) {
      setError(
        statusError instanceof Error
          ? readStatusError(statusError.message)
          : "شروع جلسه انجام نشد. دوباره تلاش کن."
      );
    } finally {
      setIsStatusSubmitting(false);
    }
  }

  async function submitAttendance() {
    if (!session || !isAttendanceEditable) {
      return;
    }

    if (!attendanceSelection) {
      setAttendanceError("وضعیت حضور و غیاب را انتخاب کن.");
      return;
    }

    setIsAttendanceSubmitting(true);
    setAttendanceError("");
    setSuccess("");

    try {
      const updatedAttendance = await markSessionAttendance(
        accessToken,
        session.id,
        {
          status: attendanceSelection,
          ...(attendanceSelection === "EXCUSED" &&
          coordinatedAbsenceNote.trim()
            ? { note: coordinatedAbsenceNote.trim() }
            : {})
        }
      );
      setAttendance(updatedAttendance);
      setSubmittedAttendanceStatus(attendanceSelection);
      setSuccess("حضور و غیاب ثبت شد.");
    } catch (submitError) {
      setAttendanceError(
        submitError instanceof Error
          ? readAttendanceError(submitError.message)
          : "ثبت حضور و غیاب انجام نشد. دوباره تلاش کن."
      );
    } finally {
      setIsAttendanceSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        kicker="کوئست"
        title="جزئیات این جلسه"
        description={quest?.title ?? "مدیریت جلسه کوئست"}
        action={
          <Link
            className="text-ql-body font-medium text-secondary"
            href={`/coach/quests/${questId}`}
          >
            بازگشت به کوئست
          </Link>
        }
      />

      <FloatingSuccessToast
        message={success}
        onClear={() => setSuccess("")}
      />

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
          {session.status === "SCHEDULED" ? (
            <SessionActionCard
              isSubmitting={isStatusSubmitting}
              onCancel={() => setIsCancelSessionConfirmOpen(true)}
              onStart={() => void handleStartSession()}
            />
          ) : null}
          {isSessionClosed ? (
            <p className="rounded-card border border-border bg-surface-soft px-card py-3 text-ql-body text-secondary">
              این جلسه بسته شده است.
            </p>
          ) : null}
          <SessionSummaryCard session={session} />
          <AttendancePanel
            attendance={attendance}
            error={attendanceError}
            isDisabled={!isAttendanceEditable || isAttendanceSubmitting}
            isSubmitting={isAttendanceSubmitting}
            onEndSession={() => router.push(`/coach/quests/${questId}`)}
            onOpenExcusedModal={() => setIsExcusedModalOpen(true)}
            selectedStatus={attendanceSelection}
            submittedStatus={submittedAttendanceStatus}
            session={session}
            onSelectStatus={(status) => {
              setAttendanceSelection(status);
              setAttendanceError("");
            }}
            onSubmit={() => void submitAttendance()}
          />
        </>
      ) : null}

      <CancelSessionModal
        open={isCancelSessionConfirmOpen}
        onBack={() => setIsCancelSessionConfirmOpen(false)}
        onContinue={() => router.push("/coach/support/session-cancellation")}
      />
      <ExcusedAttendanceModal
        note={coordinatedAbsenceNote}
        open={isExcusedModalOpen}
        onBack={() => setIsExcusedModalOpen(false)}
        onNoteChange={setCoordinatedAbsenceNote}
        onSubmit={() => {
          setAttendanceSelection("EXCUSED");
          setAttendanceError("");
          setIsExcusedModalOpen(false);
        }}
      />
    </div>
  );
}

function SessionActionCard({
  isSubmitting,
  onCancel,
  onStart
}: {
  isSubmitting: boolean;
  onCancel: () => void;
  onStart: () => void;
}) {
  return (
    <Card>
      <div className="grid gap-3 sm:grid-cols-2">
        <Button disabled={isSubmitting} onClick={onStart}>
          {isSubmitting ? "در حال شروع..." : "شروع جلسه"}
        </Button>
        <Button disabled={isSubmitting} variant="danger" onClick={onCancel}>
          لغو کلاس
        </Button>
      </div>
    </Card>
  );
}

function FloatingSuccessToast({
  message,
  onClear
}: {
  message: string;
  onClear: () => void;
}) {
  if (!message) {
    return null;
  }

  return (
    <div className="fixed inset-x-4 top-4 z-50 mx-auto max-w-sm">
      <div className="rounded-control border border-success/20 bg-white px-3 py-2 text-right shadow-surface">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-ql-meta font-semibold text-success">ثبت شد</p>
            <p className="mt-1 text-ql-meta text-secondary">{message}</p>
          </div>
          <button
            className="shrink-0 text-ql-meta font-medium text-muted"
            onClick={onClear}
            type="button"
          >
            بازگشت تغییرات
          </button>
        </div>
      </div>
    </div>
  );
}

function SessionSummaryCard({ session }: { session: CoachQuestSession }) {
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-ql-card-title text-foreground">خلاصه جلسه</p>
          <p className="mt-1 text-ql-meta text-secondary">
            {session.sportDiscipline.nameFa}
          </p>
        </div>
        <Badge tone={sessionStatusTones[session.status]}>
          {sessionStatusLabels[session.status]}
        </Badge>
      </div>

      <div className="mt-4 grid gap-3">
        <InfoLine label="تاریخ" value={formatDate(session.startsAt)} />
        <InfoLine
          dir="ltr"
          label="زمان"
          value={`${formatTime(session.startsAt)} - ${formatTime(session.endsAt)}`}
        />
        <InfoLine label="شرکت‌کننده" value={readSessionAthleteName(session)} />
        <InfoLine
          label="یادداشت مربی"
          value={session.coachNote || "یادداشتی ثبت نشده است."}
        />
      </div>
    </Card>
  );
}

function AttendancePanel({
  attendance,
  error,
  isDisabled,
  isSubmitting,
  onEndSession,
  onOpenExcusedModal,
  onSelectStatus,
  onSubmit,
  selectedStatus,
  submittedStatus,
  session
}: {
  attendance: CoachAttendanceSession | null;
  error: string;
  isDisabled: boolean;
  isSubmitting: boolean;
  onEndSession: () => void;
  onOpenExcusedModal: () => void;
  onSelectStatus: (status: AttendanceSelection) => void;
  onSubmit: () => void;
  selectedStatus: AttendanceSelection | "";
  submittedStatus: AttendanceSelection | "";
  session: CoachQuestSession;
}) {
  const currentStatus = attendance?.attendance?.status ?? null;
  const rows = buildAttendanceRows(session);
  const isProfileMissing = !readSessionAthleteProfileId(session);
  const isSessionClosed =
    session.status === "COMPLETED" ||
    session.status === "CANCELLED" ||
    session.status === "NO_SHOW";
  const hasSubmittedAttendance = Boolean(currentStatus);
  const canEndSession =
    Boolean(selectedStatus) &&
    hasSubmittedAttendance &&
    submittedStatus === selectedStatus;

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-ql-card-title text-foreground">حضور و غیاب</p>
          <p className="mt-1 text-ql-meta text-secondary">
            وضعیت همین جلسه را ثبت کن.
          </p>
        </div>
        <Badge tone={currentStatus ? attendanceTones[currentStatus] : "neutral"}>
          {currentStatus ? attendanceLabels[currentStatus] : "ثبت نشده"}
        </Badge>
      </div>

      {session.status === "SCHEDULED" ? (
        <p className="mt-3 rounded-control border border-border bg-surface-soft px-3 py-2 text-ql-body text-secondary">
          برای ثبت حضور و غیاب، ابتدا جلسه را شروع کن.
        </p>
      ) : null}

      {isSessionClosed ? (
        <p className="mt-3 rounded-control border border-border bg-surface-soft px-3 py-2 text-ql-body text-secondary">
          این جلسه بسته شده است.
        </p>
      ) : null}

      {isProfileMissing ? (
        <p className="mt-3 rounded-control border border-border bg-surface-soft px-3 py-2 text-ql-body text-secondary">
          برای ثبت حضور، این جلسه باید به پروفایل ورزشکار متصل باشد.
        </p>
      ) : null}

      {error ? (
        <p className="mt-3 rounded-control border border-danger/20 bg-danger/5 px-3 py-2 text-ql-body text-danger">
          {error}
        </p>
      ) : null}

      <div className="mt-3 grid gap-2">
        {rows.map((row) => (
          <div
            className="flex flex-col gap-3 rounded-control border border-border/70 bg-white px-3 py-3 sm:flex-row sm:items-center sm:justify-between"
            key={row.id}
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-action/10 text-ql-body font-bold text-action">
                {row.displayName.slice(0, 1)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-ql-body font-semibold text-foreground">
                  {row.displayName}
                </p>
                <p className="mt-1 text-ql-meta text-muted">
                  {currentStatus
                    ? attendanceLabels[currentStatus]
                    : "حضور و غیاب ثبت نشده"}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5 sm:w-auto">
              {attendanceOptions.map((option) => {
                const isSelected = selectedStatus === option.value;

                return (
                  <button
                    className={[
                      "inline-flex min-h-9 items-center justify-center gap-1 rounded-control border px-2 text-ql-meta font-semibold shadow-soft transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                      readAttendanceOptionClass(option.value, isSelected)
                    ].join(" ")}
                    disabled={isDisabled || isProfileMissing}
                    key={option.value}
                    onClick={() => {
                      if (option.value === "EXCUSED") {
                        onOpenExcusedModal();
                        return;
                      }

                      onSelectStatus(option.value);
                    }}
                    type="button"
                  >
                    <span aria-hidden="true">{option.marker}</span>
                    <span>{option.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {session.status === "IN_PROGRESS" ? (
        <div className="mt-3 grid gap-2">
          <Button
            className="w-full bg-success text-white hover:bg-success/90"
            disabled={isDisabled || isProfileMissing}
            onClick={onSubmit}
          >
            {isSubmitting ? "در حال ثبت..." : "ثبت حضور و غیاب"}
          </Button>
          <Button
            className="w-full"
            disabled={!canEndSession}
            variant="secondary"
            onClick={onEndSession}
          >
            پایان جلسه
          </Button>
        </div>
      ) : null}
    </Card>
  );
}

function CancelSessionModal({
  onBack,
  onContinue,
  open
}: {
  onBack: () => void;
  onContinue: () => void;
  open: boolean;
}) {
  return (
    <Modal
      description={
        <span className="whitespace-pre-line">
          {
            "شما فقط تا ۲۴ ساعت قبل از کلاس می‌توانید کلاس را لغو کنید، آن هم فقط در صورتی که از قبل جلسه جبرانی را ساخته باشید.\nکمتر از ۲۴ ساعت نیاز به تماس با پشتیبانی دارید."
          }
        </span>
      }
      footer={
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={onBack}>
            برگشت
          </Button>
          <Button onClick={onContinue}>ادامه</Button>
        </div>
      }
      open={open}
      title="لغو کلاس"
    />
  );
}

function ExcusedAttendanceModal({
  note,
  onBack,
  onNoteChange,
  onSubmit,
  open
}: {
  note: string;
  onBack: () => void;
  onNoteChange: (value: string) => void;
  onSubmit: () => void;
  open: boolean;
}) {
  return (
    <Modal
      footer={
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={onBack}>
            برگشت
          </Button>
          <Button onClick={onSubmit}>ثبت</Button>
        </div>
      }
      open={open}
      title="هماهنگ‌شده"
    >
      <label className="grid gap-2">
        <span className="text-ql-body font-medium text-foreground">
          علت هماهنگ‌شدن غیبت را بنویس.
        </span>
        <Textarea
          maxLength={500}
          value={note}
          onChange={(event) => onNoteChange(event.target.value)}
        />
        <span className="text-left text-ql-meta text-muted" dir="ltr">
          {note.length}/500
        </span>
      </label>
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
          : "برای مشاهده جزئیات این جلسه، حساب مربی باید تایید شده باشد."
      }
      title="جزئیات این جلسه پس از تایید مربی فعال می‌شود."
    />
  );
}

function SessionDetailLoadingState() {
  return (
    <div className="grid gap-3">
      <LoadingSkeleton />
      <LoadingSkeleton className="h-36 w-full" />
      <LoadingSkeleton className="h-44 w-full" />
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
    <div className="flex items-center justify-between gap-3 border-b border-border pb-2 last:border-b-0 last:pb-0">
      <span className="text-ql-meta text-muted">{label}</span>
      <span className="text-left text-ql-body font-medium text-foreground" dir={dir}>
        {value}
      </span>
    </div>
  );
}

function readSessionAthleteName(session: CoachQuestSession) {
  return (
    session.athlete.displayName ||
    session.athlete.publicName ||
    session.relationship.localDisplayName ||
    "شرکت‌کننده"
  );
}

function readSessionAthleteProfileId(session: CoachQuestSession) {
  return session.athlete.profileId ?? session.athleteProfileId ?? null;
}

function buildAttendanceRows(session: CoachQuestSession) {
  return [
    {
      id: session.athlete.profileId ?? session.athleteProfileId ?? session.id,
      displayName: readSessionAthleteName(session)
    }
  ].sort((first, second) =>
    first.displayName.localeCompare(second.displayName, "fa")
  );
}

function readAttendanceOptionClass(
  status: AttendanceSelection,
  isSelected: boolean
) {
  if (status === "PRESENT") {
    return isSelected
      ? "border-success bg-success text-white"
      : "border-success/25 bg-success/10 text-success";
  }

  if (status === "ABSENT") {
    return isSelected
      ? "border-danger bg-danger text-white"
      : "border-danger/25 bg-danger/10 text-danger";
  }

  return isSelected
    ? "border-warning bg-warning text-white"
    : "border-warning/25 bg-warning/10 text-warning";
}

function readSelectableAttendanceStatus(
  status: AttendanceStatus | null | undefined
): AttendanceSelection | "" {
  return attendanceOptions.some((option) => option.value === status)
    ? (status as AttendanceSelection)
    : "";
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium"
  }).format(new Date(value));
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat("fa-IR", {
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

function readFriendlyError(message: string) {
  if (message.includes("Unauthorized")) {
    return "برای مشاهده جزئیات این جلسه دوباره وارد حساب شو.";
  }

  if (message.includes("not found")) {
    return "جلسه پیدا نشد یا به این حساب تعلق ندارد.";
  }

  return "جزئیات این جلسه دریافت نشد. دوباره تلاش کن.";
}

function readStatusError(message: string) {
  const lowerMessage = message.toLowerCase();

  if (
    lowerMessage.includes("transition") ||
    lowerMessage.includes("allowed") ||
    lowerMessage.includes("status")
  ) {
    return "تغییر وضعیت این جلسه مجاز نیست.";
  }

  if (lowerMessage.includes("unauthorized")) {
    return "برای شروع جلسه دوباره وارد حساب شو.";
  }

  return "شروع جلسه انجام نشد. دوباره تلاش کن.";
}

function readAttendanceError(message: string) {
  const lowerMessage = message.toLowerCase();

  if (lowerMessage.includes("unauthorized")) {
    return "برای ثبت حضور و غیاب دوباره وارد حساب شو.";
  }

  if (
    lowerMessage.includes("forbidden") ||
    lowerMessage.includes("required") ||
    lowerMessage.includes("verification")
  ) {
    return "دسترسی ثبت حضور و غیاب برای این حساب فعال نیست.";
  }

  if (lowerMessage.includes("athlete profile")) {
    return "برای ثبت حضور، این جلسه باید به پروفایل ورزشکار متصل باشد.";
  }

  if (lowerMessage.includes("not found")) {
    return "جلسه پیدا نشد یا به این حساب تعلق ندارد.";
  }

  return "ثبت حضور و غیاب انجام نشد. دوباره تلاش کن.";
}
