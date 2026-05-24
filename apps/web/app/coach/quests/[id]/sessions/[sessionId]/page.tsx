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
  markQuestSessionAttendance,
  type AttendanceStatus,
  type CoachQuest,
  type CoachQuestSessionDetailResponse,
  type CoachQuestSessionParticipant,
  type CoachVerificationStatusResponse,
  type QuestSessionStatus,
  updateCoachQuestSessionStatus
} from "../../../../../../lib/auth-client";

type AttendanceSelection = Extract<
  AttendanceStatus,
  "PRESENT" | "ABSENT" | "LATE" | "EXCUSED"
>;

type AttendanceSelectionByParticipantId = Record<string, AttendanceSelection | "">;
type AttendanceErrorByParticipantId = Record<string, string>;

const sessionStatusLabels: Record<QuestSessionStatus, string> = {
  SCHEDULED: "زمان‌بندی‌شده",
  IN_PROGRESS: "در حال برگزاری",
  COMPLETED: "پایان‌یافته",
  CANCELLED: "لغو شده"
};

const sessionStatusTones: Record<
  QuestSessionStatus,
  "neutral" | "success" | "warning" | "danger" | "accent"
> = {
  SCHEDULED: "accent",
  IN_PROGRESS: "warning",
  COMPLETED: "success",
  CANCELLED: "danger"
};

const attendanceOptions: Array<{
  value: AttendanceSelection;
  label: string;
}> = [
  { value: "PRESENT", label: "حاضر" },
  { value: "ABSENT", label: "غایب" },
  { value: "LATE", label: "دیرکرد" },
  { value: "EXCUSED", label: "هماهنگ‌شده" }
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
    <CoachAppShell maxWidth="mobile" title="جزئیات جلسه">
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
  const [detail, setDetail] =
    useState<CoachQuestSessionDetailResponse | null>(null);
  const [selectedStatuses, setSelectedStatuses] =
    useState<AttendanceSelectionByParticipantId>({});
  const [attendanceErrors, setAttendanceErrors] =
    useState<AttendanceErrorByParticipantId>({});
  const [activeExcusedParticipantId, setActiveExcusedParticipantId] =
    useState("");
  const [excusedReason, setExcusedReason] = useState("");
  const [error, setError] = useState("");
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
    setAttendanceErrors({});
    setSuccess("");

    try {
      const verificationResult = await getCoachVerificationStatus(accessToken);
      setVerification(verificationResult);

      if (verificationResult.verification.status !== "APPROVED") {
        setQuest(null);
        setDetail(null);
        setSelectedStatuses({});
        return;
      }

      const [questResult, detailResult] = await Promise.all([
        getCoachQuest(accessToken, questId),
        getCoachQuestSession(accessToken, questId, sessionId)
      ]);

      setQuest(questResult);
      setDetail(detailResult);
      setSelectedStatuses(readInitialAttendanceSelections(detailResult));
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
  const session = detail?.session ?? null;
  const participants = detail?.participants ?? [];
  const isInProgress = session?.status === "IN_PROGRESS";
  const isScheduled = session?.status === "SCHEDULED";
  const isClosed =
    session?.status === "COMPLETED" || session?.status === "CANCELLED";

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
      setDetail((current) =>
        current ? { ...current, session: updatedSession } : current
      );
      setSuccess("جلسه شروع شد.");
    } catch (statusError) {
      setError(
        statusError instanceof Error
          ? readStatusError(statusError.message)
          : "شروع جلسه انجام نشد."
      );
    } finally {
      setIsStatusSubmitting(false);
    }
  }

  async function handleCompleteSession() {
    if (!session || !quest) {
      return;
    }

    if (!session.attendanceSummary.isComplete) {
      setError("برای پایان جلسه، حضور همه ورزشکاران باید ثبت شود.");
      return;
    }

    setIsStatusSubmitting(true);
    setError("");
    setSuccess("");

    try {
      await updateCoachQuestSessionStatus(accessToken, quest.id, session.id, {
        status: "COMPLETED"
      });
      router.push(`/coach/quests/${quest.id}`);
    } catch (statusError) {
      setError(
        statusError instanceof Error
          ? readStatusError(statusError.message)
          : "پایان جلسه انجام نشد."
      );
    } finally {
      setIsStatusSubmitting(false);
    }
  }

  async function markAttendance(
    participant: CoachQuestSessionParticipant,
    status: AttendanceSelection,
    reason?: string
  ) {
    if (!session || !quest || session.status !== "IN_PROGRESS") {
      return;
    }

    setIsAttendanceSubmitting(true);
    setAttendanceErrors((current) => ({
      ...current,
      [participant.questParticipantId]: ""
    }));
    setSuccess("");

    try {
      const updatedDetail = await markQuestSessionAttendance(
        accessToken,
        quest.id,
        session.id,
        participant.questParticipantId,
        {
          status,
          ...(status === "EXCUSED" && reason?.trim()
            ? { excusedReason: reason.trim() }
            : {})
        }
      );

      setDetail(updatedDetail);
      setSelectedStatuses(readInitialAttendanceSelections(updatedDetail));
      setSuccess("حضور و غیاب ثبت شد.");
    } catch (attendanceError) {
      setAttendanceErrors((current) => ({
        ...current,
        [participant.questParticipantId]:
          attendanceError instanceof Error
            ? readAttendanceError(attendanceError.message)
            : "ثبت حضور و غیاب انجام نشد."
      }));
    } finally {
      setIsAttendanceSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        kicker="کوئست"
        title="جزئیات جلسه"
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

      {!isLoading && isApproved && session && detail ? (
        <>
          {error ? <Toast description={error} title="خطا" tone="danger" /> : null}

          {isScheduled ? (
            <SessionActionCard
              isSubmitting={isStatusSubmitting}
              onCancel={() => setIsCancelSessionConfirmOpen(true)}
              onStart={() => void handleStartSession()}
            />
          ) : null}

          {isClosed ? (
            <p className="rounded-card border border-border bg-surface-soft px-card py-3 text-ql-body text-secondary">
              این جلسه در وضعیت نهایی است و فقط برای مشاهده نمایش داده می‌شود.
            </p>
          ) : null}

          <SessionSummaryCard detail={detail} />

          <AttendancePanel
            errors={attendanceErrors}
            isDisabled={!isInProgress || isAttendanceSubmitting}
            isSubmitting={isAttendanceSubmitting}
            onComplete={() => void handleCompleteSession()}
            onOpenExcusedModal={(participantId) => {
              setActiveExcusedParticipantId(participantId);
              setExcusedReason("");
              setIsExcusedModalOpen(true);
            }}
            onSelectStatus={(participant, status) => {
              if (status === "EXCUSED") {
                setActiveExcusedParticipantId(participant.questParticipantId);
                setExcusedReason("");
                setIsExcusedModalOpen(true);
                return;
              }

              setSelectedStatuses((current) => ({
                ...current,
                [participant.questParticipantId]: status
              }));
              void markAttendance(participant, status);
            }}
            participants={participants}
            selectedStatuses={selectedStatuses}
            sessionStatus={session.status}
            summary={session.attendanceSummary}
          />
        </>
      ) : null}

      <CancelSessionModal
        open={isCancelSessionConfirmOpen}
        onBack={() => setIsCancelSessionConfirmOpen(false)}
        onContinue={() => router.push("/coach/support/session-cancellation")}
      />

      <ExcusedAttendanceModal
        note={excusedReason}
        open={isExcusedModalOpen}
        onBack={() => setIsExcusedModalOpen(false)}
        onNoteChange={setExcusedReason}
        onSubmit={() => {
          const participant = participants.find(
            (item) => item.questParticipantId === activeExcusedParticipantId
          );

          if (participant) {
            setSelectedStatuses((current) => ({
              ...current,
              [participant.questParticipantId]: "EXCUSED"
            }));
            void markAttendance(participant, "EXCUSED", excusedReason);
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
          لغو جلسه
        </Button>
      </div>
    </Card>
  );
}

function SessionSummaryCard({
  detail
}: {
  detail: CoachQuestSessionDetailResponse;
}) {
  const { session } = detail;

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-ql-card-title text-foreground">خلاصه جلسه</p>
          <p className="mt-1 text-ql-meta text-secondary">
            {detail.quest.title}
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
        <InfoLine label="مکان جلسه" value={session.locationText || "ثبت نشده"} />
        <InfoLine label="آدرس جلسه" value={session.addressText || "ثبت نشده"} />
        <InfoLine
          label="ملاحظات این جلسه"
          value={session.considerations || "ملاحظاتی ثبت نشده است."}
        />
      </div>
    </Card>
  );
}

function AttendancePanel({
  errors,
  isDisabled,
  isSubmitting,
  onComplete,
  onOpenExcusedModal,
  onSelectStatus,
  participants,
  selectedStatuses,
  sessionStatus,
  summary
}: {
  errors: AttendanceErrorByParticipantId;
  isDisabled: boolean;
  isSubmitting: boolean;
  onComplete: () => void;
  onOpenExcusedModal: (participantId: string) => void;
  onSelectStatus: (
    participant: CoachQuestSessionParticipant,
    status: AttendanceSelection
  ) => void;
  participants: CoachQuestSessionParticipant[];
  selectedStatuses: AttendanceSelectionByParticipantId;
  sessionStatus: QuestSessionStatus;
  summary: CoachQuestSessionDetailResponse["session"]["attendanceSummary"];
}) {
  const isReadOnly =
    sessionStatus === "COMPLETED" || sessionStatus === "CANCELLED";
  const canComplete = sessionStatus === "IN_PROGRESS" && summary.isComplete;

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-ql-card-title text-foreground">حضور و غیاب</p>
          <p className="mt-1 text-ql-meta text-secondary">
            برای هر ورزشکار وضعیت همین جلسه را ثبت کن.
          </p>
        </div>
        <Badge tone={summary.isComplete ? "success" : "neutral"}>
          {toPersianNumber(summary.marked)} از {toPersianNumber(summary.total)}
        </Badge>
      </div>

      {sessionStatus === "SCHEDULED" ? (
        <p className="mt-3 rounded-control border border-border bg-surface-soft px-3 py-2 text-ql-body text-secondary">
          برای ثبت حضور و غیاب، ابتدا جلسه را شروع کن.
        </p>
      ) : null}

      {isReadOnly ? (
        <p className="mt-3 rounded-control border border-border bg-surface-soft px-3 py-2 text-ql-body text-secondary">
          حضور و غیاب این جلسه فقط برای مشاهده نمایش داده می‌شود.
        </p>
      ) : null}

      <div className="mt-3 grid gap-2">
        {participants.map((participant) => {
          const currentStatus = participant.attendance?.status ?? null;
          const selectedStatus =
            selectedStatuses[participant.questParticipantId] ?? "";
          const rowError = errors[participant.questParticipantId] ?? "";
          const isRowDisabled = isDisabled || isReadOnly;

          return (
            <div
              className="grid gap-3 rounded-control border border-border/70 bg-white px-3 py-3"
              key={participant.questParticipantId}
            >
              <div className="flex min-w-0 items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-action/10 text-ql-body font-bold text-action">
                    {readParticipantName(participant).slice(0, 1)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-ql-body font-semibold text-foreground">
                      {readParticipantName(participant)}
                    </p>
                    <p className="mt-1 text-ql-meta text-muted" dir="ltr">
                      {participant.phone}
                    </p>
                  </div>
                </div>
                {currentStatus ? (
                  <Badge tone={attendanceTones[currentStatus]}>
                    {attendanceLabels[currentStatus]}
                  </Badge>
                ) : (
                  <Badge tone="neutral">حضور هنوز ثبت نشده</Badge>
                )}
              </div>

              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {attendanceOptions.map((option) => {
                  const isSelected = selectedStatus === option.value;

                  return (
                    <button
                      className={[
                        "inline-flex min-h-9 items-center justify-center rounded-control border px-2 text-ql-meta font-semibold shadow-soft transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                        readAttendanceOptionClass(option.value, isSelected)
                      ].join(" ")}
                      disabled={isRowDisabled}
                      key={option.value}
                      onClick={() => {
                        if (option.value === "EXCUSED") {
                          onOpenExcusedModal(participant.questParticipantId);
                          return;
                        }

                        onSelectStatus(participant, option.value);
                      }}
                      type="button"
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>

              {participant.attendance?.excusedReason ? (
                <p className="rounded-control bg-surface-soft px-3 py-2 text-ql-meta text-secondary">
                  {participant.attendance.excusedReason}
                </p>
              ) : null}

              {rowError ? (
                <p className="text-ql-meta text-danger">{rowError}</p>
              ) : null}
            </div>
          );
        })}
      </div>

      {sessionStatus === "IN_PROGRESS" ? (
        <div className="mt-3 grid gap-2">
          <Button
            className="w-full"
            disabled={!canComplete || isSubmitting}
            variant="secondary"
            onClick={onComplete}
          >
            پایان جلسه
          </Button>
          {!summary.isComplete ? (
            <p className="text-center text-ql-meta text-muted">
              برای پایان جلسه، حضور همه ورزشکاران باید ثبت شود.
            </p>
          ) : null}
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
            "برای لغو جلسه در این مرحله، درخواست پشتیبانی ثبت می‌شود.\nلغو مستقیم جلسه در جریان بعدی کامل می‌شود."
          }
        </span>
      }
      open={open}
      title="لغو جلسه"
    >
      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" onClick={onBack}>
          بازگشت
        </Button>
        <Button variant="danger" onClick={onContinue}>
          ادامه
        </Button>
      </div>
    </Modal>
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
    <Modal open={open} title="هماهنگ‌شده">
      <div className="grid gap-3">
        <Textarea
          maxLength={500}
          placeholder="دلیل هماهنگی یا موجه بودن غیبت"
          value={note}
          onChange={(event) => onNoteChange(event.target.value)}
        />
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={onBack}>
            بازگشت
          </Button>
          <Button onClick={onSubmit}>ثبت</Button>
        </div>
      </div>
    </Modal>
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
            بستن
          </button>
        </div>
      </div>
    </div>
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
        <Link className="font-semibold text-action" href="/coach/verification">
          تکمیل تایید مربی
        </Link>
      }
      description={`وضعیت فعلی تایید مربی: ${verification.verification.status}`}
      title="جزئیات جلسه پس از تایید مربی فعال می‌شود."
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

function readInitialAttendanceSelections(
  detail: CoachQuestSessionDetailResponse
): AttendanceSelectionByParticipantId {
  return Object.fromEntries(
    detail.participants.map((participant) => [
      participant.questParticipantId,
      readSelectableAttendanceStatus(participant.attendance?.status)
    ])
  );
}

function readSelectableAttendanceStatus(
  status: AttendanceStatus | null | undefined
): AttendanceSelection | "" {
  return attendanceOptions.some((option) => option.value === status)
    ? (status as AttendanceSelection)
    : "";
}

function readParticipantName(participant: CoachQuestSessionParticipant) {
  return participant.displayName || "ورزشکار";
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

  if (status === "LATE") {
    return isSelected
      ? "border-warning bg-warning text-white"
      : "border-warning/25 bg-warning/10 text-warning";
  }

  return isSelected
    ? "border-action bg-action text-white"
    : "border-action/25 bg-action/10 text-action";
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
  const lowerMessage = message.toLowerCase();

  if (lowerMessage.includes("unauthorized")) {
    return "برای مشاهده جزئیات جلسه دوباره وارد حساب شو.";
  }

  if (lowerMessage.includes("not found")) {
    return "جلسه پیدا نشد یا به این حساب تعلق ندارد.";
  }

  return "جزئیات جلسه دریافت نشد. دوباره تلاش کن.";
}

function readStatusError(message: string) {
  const lowerMessage = message.toLowerCase();

  if (lowerMessage.includes("attendance") || lowerMessage.includes("incomplete")) {
    return "برای پایان جلسه، حضور همه ورزشکاران باید ثبت شود.";
  }

  if (
    lowerMessage.includes("transition") ||
    lowerMessage.includes("allowed") ||
    lowerMessage.includes("status")
  ) {
    return "تغییر وضعیت این جلسه مجاز نیست.";
  }

  if (lowerMessage.includes("unauthorized")) {
    return "برای تغییر وضعیت جلسه دوباره وارد حساب شو.";
  }

  return "تغییر وضعیت جلسه انجام نشد. دوباره تلاش کن.";
}

function readAttendanceError(message: string) {
  const lowerMessage = message.toLowerCase();

  if (lowerMessage.includes("unauthorized")) {
    return "برای ثبت حضور و غیاب دوباره وارد حساب شو.";
  }

  if (lowerMessage.includes("in progress")) {
    return "برای ثبت حضور و غیاب، جلسه باید در حال برگزاری باشد.";
  }

  if (lowerMessage.includes("locked") || lowerMessage.includes("forbidden")) {
    return "حضور و غیاب این جلسه قابل تغییر نیست.";
  }

  if (lowerMessage.includes("not found")) {
    return "ورزشکار یا جلسه پیدا نشد.";
  }

  return "ثبت حضور و غیاب انجام نشد. دوباره تلاش کن.";
}
