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
  listCoachQuestSessions,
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

type AttendanceBySessionId = Record<string, CoachAttendanceSession | null>;

type AttendanceSelectionBySessionId = Record<string, AttendanceSelection | "">;

type AttendanceErrorBySessionId = Record<string, string>;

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
  const [groupSessions, setGroupSessions] = useState<CoachQuestSession[]>([]);
  const [attendanceBySessionId, setAttendanceBySessionId] =
    useState<AttendanceBySessionId>({});
  const [attendanceSelectionBySessionId, setAttendanceSelectionBySessionId] =
    useState<AttendanceSelectionBySessionId>({});
  const [submittedAttendanceBySessionId, setSubmittedAttendanceBySessionId] =
    useState<AttendanceSelectionBySessionId>({});
  const [coordinatedAbsenceNote, setCoordinatedAbsenceNote] = useState("");
  const [activeExcusedSessionId, setActiveExcusedSessionId] = useState("");
  const [error, setError] = useState("");
  const [attendanceErrorBySessionId, setAttendanceErrorBySessionId] =
    useState<AttendanceErrorBySessionId>({});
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
    setAttendanceErrorBySessionId({});
    setSuccess("");

    try {
      const verificationResult = await getCoachVerificationStatus(accessToken);
      setVerification(verificationResult);

      if (verificationResult.verification.status !== "APPROVED") {
        setQuest(null);
        setSession(null);
        setGroupSessions([]);
        setAttendanceBySessionId({});
        return;
      }

      const [questResult, sessionResult, sessionsResult] = await Promise.all([
        getCoachQuest(accessToken, questId),
        getCoachQuestSession(accessToken, questId, sessionId),
        listCoachQuestSessions(accessToken, questId, { limit: 100 })
      ]);
      const siblingSessions = sessionsResult.items
        .filter((item) => isSameQuestSessionGroup(item, sessionResult))
        .sort(compareQuestSessionsByAthlete);

      setQuest(questResult);
      setSession(sessionResult);
      setGroupSessions(siblingSessions.length ? siblingSessions : [sessionResult]);

      await loadAttendanceForSessions(siblingSessions.length ? siblingSessions : [sessionResult]);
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
  const displayedGroupSessions = groupSessions.length
    ? groupSessions
    : session
      ? [session]
      : [];
  const isAttendanceEditable = displayedGroupSessions.some(
    (item) => item.status === "IN_PROGRESS"
  );
  const hasScheduledSessions = displayedGroupSessions.some(
    (item) => item.status === "SCHEDULED"
  );
  const isSessionClosed =
    displayedGroupSessions.length > 0 &&
    displayedGroupSessions.every(
      (item) =>
        item.status === "COMPLETED" ||
        item.status === "CANCELLED" ||
        item.status === "NO_SHOW"
    );

  async function loadAttendanceForSessions(sessions: CoachQuestSession[]) {
    const results = await Promise.allSettled(
      sessions.map((item) => getSessionAttendance(accessToken, item.id))
    );
    const nextAttendance: AttendanceBySessionId = {};
    const nextSelections: AttendanceSelectionBySessionId = {};
    const nextSubmitted: AttendanceSelectionBySessionId = {};
    const nextErrors: AttendanceErrorBySessionId = {};

    results.forEach((result, index) => {
      const item = sessions[index];

      if (!item) {
        return;
      }

      if (result.status === "fulfilled") {
        const selectedStatus = readSelectableAttendanceStatus(
          result.value.attendance?.status
        );

        nextAttendance[item.id] = result.value;
        nextSelections[item.id] = selectedStatus;
        nextSubmitted[item.id] = selectedStatus;
        return;
      }

      nextAttendance[item.id] = null;
      nextSelections[item.id] = "";
      nextSubmitted[item.id] = "";
      nextErrors[item.id] =
        result.reason instanceof Error
          ? readAttendanceError(result.reason.message)
          : "وضعیت حضور و غیاب دریافت نشد.";
    });

    setAttendanceBySessionId(nextAttendance);
    setAttendanceSelectionBySessionId(nextSelections);
    setSubmittedAttendanceBySessionId(nextSubmitted);
    setAttendanceErrorBySessionId(nextErrors);
  }

  async function handleStartSession() {
    const scheduledSessions = displayedGroupSessions.filter(
      (item) => item.status === "SCHEDULED"
    );

    if (!quest || !scheduledSessions.length) {
      return;
    }

    setIsStatusSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const updatedSessions = await Promise.all(
        scheduledSessions.map((item) =>
          updateCoachQuestSessionStatus(accessToken, quest.id, item.id, {
            status: "IN_PROGRESS"
          })
        )
      );
      const updatedById = new Map(
        updatedSessions.map((updatedSession) => [updatedSession.id, updatedSession])
      );

      setGroupSessions((current) =>
        current.map((item) => updatedById.get(item.id) ?? item)
      );
      setSession((current) =>
        current ? updatedById.get(current.id) ?? current : current
      );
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
    const editableSessions = displayedGroupSessions.filter(
      (item) => item.status === "IN_PROGRESS"
    );

    if (!editableSessions.length || !isAttendanceEditable) {
      return;
    }

    const missingSelection = editableSessions.find(
      (item) => !attendanceSelectionBySessionId[item.id]
    );

    if (missingSelection) {
      setAttendanceErrorBySessionId((current) => ({
        ...current,
        [missingSelection.id]: "وضعیت حضور و غیاب را انتخاب کن."
      }));
      return;
    }

    setIsAttendanceSubmitting(true);
    setAttendanceErrorBySessionId({});
    setSuccess("");

    try {
      const updatedAttendances = await Promise.all(
        editableSessions.map((item) => {
          const selectedStatus = attendanceSelectionBySessionId[
            item.id
          ] as AttendanceSelection;

          return markSessionAttendance(accessToken, item.id, {
            status: selectedStatus,
            ...(selectedStatus === "EXCUSED" && coordinatedAbsenceNote.trim()
              ? { note: coordinatedAbsenceNote.trim() }
              : {})
          });
        })
      );

      setAttendanceBySessionId((current) => ({
        ...current,
        ...Object.fromEntries(
          updatedAttendances.map((updatedAttendance) => [
            updatedAttendance.session.id,
            updatedAttendance
          ])
        )
      }));
      setSubmittedAttendanceBySessionId((current) => ({
        ...current,
        ...Object.fromEntries(
          editableSessions.map((item) => [
            item.id,
            attendanceSelectionBySessionId[item.id] ?? ""
          ])
        )
      }));
      setSuccess("حضور و غیاب ثبت شد.");
    } catch (submitError) {
      const message =
        submitError instanceof Error
          ? readAttendanceError(submitError.message)
          : "ثبت حضور و غیاب انجام نشد. دوباره تلاش کن.";

      setAttendanceErrorBySessionId(
        Object.fromEntries(editableSessions.map((item) => [item.id, message]))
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
          {hasScheduledSessions ? (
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
            attendanceBySessionId={attendanceBySessionId}
            attendanceErrorBySessionId={attendanceErrorBySessionId}
            isDisabled={!isAttendanceEditable || isAttendanceSubmitting}
            isSubmitting={isAttendanceSubmitting}
            onEndSession={() => router.push(`/coach/quests/${questId}`)}
            onOpenExcusedModal={(rowSessionId) => {
              setActiveExcusedSessionId(rowSessionId);
              setIsExcusedModalOpen(true);
            }}
            selectedStatuses={attendanceSelectionBySessionId}
            sessions={displayedGroupSessions}
            submittedStatuses={submittedAttendanceBySessionId}
            onSelectStatus={(rowSessionId, status) => {
              setAttendanceSelectionBySessionId((current) => ({
                ...current,
                [rowSessionId]: status
              }));
              setAttendanceErrorBySessionId((current) => ({
                ...current,
                [rowSessionId]: ""
              }));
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
          if (activeExcusedSessionId) {
            setAttendanceSelectionBySessionId((current) => ({
              ...current,
              [activeExcusedSessionId]: "EXCUSED"
            }));
            setAttendanceErrorBySessionId((current) => ({
              ...current,
              [activeExcusedSessionId]: ""
            }));
          }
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
  attendanceBySessionId,
  attendanceErrorBySessionId,
  isDisabled,
  isSubmitting,
  onEndSession,
  onOpenExcusedModal,
  onSelectStatus,
  onSubmit,
  selectedStatuses,
  sessions,
  submittedStatuses
}: {
  attendanceBySessionId: AttendanceBySessionId;
  attendanceErrorBySessionId: AttendanceErrorBySessionId;
  isDisabled: boolean;
  isSubmitting: boolean;
  onEndSession: () => void;
  onOpenExcusedModal: (sessionId: string) => void;
  onSelectStatus: (sessionId: string, status: AttendanceSelection) => void;
  onSubmit: () => void;
  selectedStatuses: AttendanceSelectionBySessionId;
  sessions: CoachQuestSession[];
  submittedStatuses: AttendanceSelectionBySessionId;
}) {
  const hasInProgressSession = sessions.some(
    (session) => session.status === "IN_PROGRESS"
  );
  const hasScheduledSession = sessions.some(
    (session) => session.status === "SCHEDULED"
  );
  const isEverySessionClosed =
    sessions.length > 0 &&
    sessions.every(
      (session) =>
        session.status === "COMPLETED" ||
        session.status === "CANCELLED" ||
        session.status === "NO_SHOW"
    );
  const canEndSession =
    hasInProgressSession &&
    sessions
      .filter((session) => session.status === "IN_PROGRESS")
      .every((session) => {
        const currentStatus =
          attendanceBySessionId[session.id]?.attendance?.status ?? null;

        return (
          Boolean(currentStatus) &&
          Boolean(selectedStatuses[session.id]) &&
          submittedStatuses[session.id] === selectedStatuses[session.id]
        );
      });

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-ql-card-title text-foreground">حضور و غیاب</p>
          <p className="mt-1 text-ql-meta text-secondary">
            برای هر ورزشکار، وضعیت همین جلسه را ثبت کن.
          </p>
        </div>
        <Badge tone="neutral">{toPersianNumber(sessions.length)} ورزشکار</Badge>
      </div>

      {hasScheduledSession ? (
        <p className="mt-3 rounded-control border border-border bg-surface-soft px-3 py-2 text-ql-body text-secondary">
          برای ثبت حضور و غیاب، ابتدا جلسه را شروع کن.
        </p>
      ) : null}

      {isEverySessionClosed ? (
        <p className="mt-3 rounded-control border border-border bg-surface-soft px-3 py-2 text-ql-body text-secondary">
          این جلسه بسته شده است.
        </p>
      ) : null}

      <div className="mt-3 grid gap-2">
        {sessions.map((session) => {
          const currentAttendance =
            attendanceBySessionId[session.id]?.attendance ?? null;
          const currentStatus = currentAttendance?.status ?? null;
          const selectedStatus = selectedStatuses[session.id] ?? "";
          const isProfileMissing = !readSessionAthleteProfileId(session);
          const rowError = attendanceErrorBySessionId[session.id] ?? "";
          const isRowDisabled =
            isDisabled || isProfileMissing || session.status !== "IN_PROGRESS";

          return (
            <div
              className="flex flex-col gap-3 rounded-control border border-border/70 bg-white px-3 py-3 sm:flex-row sm:items-center sm:justify-between"
              key={session.id}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-action/10 text-ql-body font-bold text-action">
                  {readSessionAthleteName(session).slice(0, 1)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-ql-body font-semibold text-foreground">
                    {readSessionAthleteName(session)}
                  </p>
                  <p className="mt-1 text-ql-meta text-muted">
                    {currentStatus
                      ? attendanceLabels[currentStatus]
                      : "حضور و غیاب ثبت نشده"}
                  </p>
                  {rowError ? (
                    <p className="mt-1 text-ql-meta text-danger">{rowError}</p>
                  ) : null}
                  {isProfileMissing ? (
                    <p className="mt-1 text-ql-meta text-danger">
                      پروفایل ورزشکار متصل نیست.
                    </p>
                  ) : null}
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
                      disabled={isRowDisabled}
                      key={option.value}
                      onClick={() => {
                        if (option.value === "EXCUSED") {
                          onOpenExcusedModal(session.id);
                          return;
                        }

                        onSelectStatus(session.id, option.value);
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
          );
        })}
      </div>

      {hasInProgressSession ? (
        <div className="mt-3 grid gap-2">
          <Button
            className="w-full bg-success text-white hover:bg-success/90"
            disabled={isDisabled}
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

function isSameQuestSessionGroup(
  session: CoachQuestSession,
  selectedSession: CoachQuestSession
) {
  return (
    session.quest.id === selectedSession.quest.id &&
    session.startsAt === selectedSession.startsAt &&
    session.endsAt === selectedSession.endsAt &&
    (session.coachNote?.trim() ?? "") ===
      (selectedSession.coachNote?.trim() ?? "")
  );
}

function compareQuestSessionsByAthlete(
  first: CoachQuestSession,
  second: CoachQuestSession
) {
  const athleteNameDiff = readSessionAthleteName(first).localeCompare(
    readSessionAthleteName(second),
    "fa"
  );

  if (athleteNameDiff) {
    return athleteNameDiff;
  }

  return first.id.localeCompare(second.id);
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

function toPersianNumber(value: number) {
  return new Intl.NumberFormat("fa-IR", {
    maximumFractionDigits: 0
  }).format(value);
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
