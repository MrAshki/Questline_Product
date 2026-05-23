"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode
} from "react";
import { RequireRole } from "../../../../components/auth";
import { CoachAppShell } from "../../../../components/shells";
import {
  Badge,
  Button,
  Card,
  ErrorState,
  Input,
  LoadingSkeleton,
  LockedState,
  PageHeader,
  Textarea,
  Toast
} from "../../../../components/ui";
import {
  addQuestParticipant,
  cancelCoachQuest,
  closeCoachQuest,
  createCoachQuestSession,
  getCoachQuest,
  getCoachVerificationStatus,
  getSessionAttendance,
  listCoachQuestSessions,
  listQuestParticipants,
  publishCoachQuest,
  type AttendanceStatus,
  type CoachAttendanceSession,
  type CoachQuest,
  type CoachQuestSession,
  type CoachQuestStatus,
  type CoachQuestVisibility,
  type CoachVerificationStatusResponse,
  type CreateQuestParticipantResponse,
  type QuestParticipant,
  type QuestParticipantPaymentStatus,
  type QuestParticipantStatus,
  type SessionStatus,
} from "../../../../lib/auth-client";
import {
  getJalaliMonthLength,
  parsePersianDateTime
} from "../../../../lib/persian-date";

type ParticipantForm = {
  phone: string;
  localDisplayName: string;
};

type QuestSessionForm = {
  questParticipantId: string;
  sessionDate: string;
  startsAtTime: string;
  endsAtTime: string;
  locationText: string;
  coachNote: string;
};

type QuestAttendanceState = Record<string, CoachAttendanceSession | null>;

type QuestAttendanceTextState = Record<string, string>;

type QuestAttendanceLoadingState = Record<string, boolean>;

const initialQuestSessionForm: QuestSessionForm = {
  questParticipantId: "",
  sessionDate: "",
  startsAtTime: "",
  endsAtTime: "",
  locationText: "",
  coachNote: ""
};

const statusLabels: Record<CoachQuestStatus, string> = {
  DRAFT: "پیش‌نویس",
  PUBLISHED: "منتشر شده",
  ACTIVE: "فعال",
  COMPLETED: "تکمیل‌شده",
  CLOSED: "بسته",
  CANCELLED: "لغو شده"
};

const statusTones: Record<
  CoachQuestStatus,
  "neutral" | "success" | "warning" | "danger" | "accent"
> = {
  DRAFT: "neutral",
  PUBLISHED: "accent",
  ACTIVE: "success",
  COMPLETED: "success",
  CLOSED: "neutral",
  CANCELLED: "danger"
};

const participantStatusLabels: Record<QuestParticipantStatus, string> = {
  INVITED: "دعوت شده",
  PENDING_PAYMENT: "در انتظار پرداخت",
  ACTIVE: "فعال",
  PAUSED: "متوقف",
  COMPLETED: "تکمیل‌شده",
  CANCELLED: "لغو شده",
  REJECTED: "رد شده"
};

const paymentStatusLabels: Record<QuestParticipantPaymentStatus, string> = {
  PENDING: "در انتظار",
  PAID: "پرداخت شده",
  WAIVED: "معاف",
  CANCELLED: "لغو شده"
};

const inviteStateLabels: Record<CreateQuestParticipantResponse["inviteState"], string> = {
  EXISTING_USER: "کاربر موجود",
  EXISTING_RELATIONSHIP: "رابطه فعال موجود",
  PHONE_ONLY_INVITE: "دعوت فقط با شماره"
};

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

const attendanceOptions: Array<{ value: AttendanceStatus; label: string }> = [
  { value: "PRESENT", label: "حاضر" },
  { value: "ABSENT", label: "غایب" },
  { value: "LATE", label: "دیرکرد" },
  { value: "EXCUSED", label: "موجه" },
  { value: "CANCELLED", label: "لغو شده" }
];

const attendanceTones: Record<
  AttendanceStatus,
  "neutral" | "success" | "warning" | "danger" | "accent"
> = {
  PRESENT: "success",
  ABSENT: "danger",
  LATE: "warning",
  EXCUSED: "accent",
  CANCELLED: "neutral"
};

export default function CoachQuestDetailPage() {
  return (
    <CoachAppShell maxWidth="mobile" title="جزئیات کوئست">
      <RequireRole allowedRoles={["COACH"]}>
        {({ accessToken }) => (
          <CoachQuestDetailContent accessToken={accessToken} />
        )}
      </RequireRole>
    </CoachAppShell>
  );
}

function CoachQuestDetailContent({ accessToken }: { accessToken: string }) {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const questId = params.id;
  const prefillPhone = searchParams.get("prefillPhone") ?? "";
  const [verification, setVerification] =
    useState<CoachVerificationStatusResponse | null>(null);
  const [quest, setQuest] = useState<CoachQuest | null>(null);
  const [participants, setParticipants] = useState<QuestParticipant[]>([]);
  const [questSessions, setQuestSessions] = useState<CoachQuestSession[]>([]);
  const [form, setForm] = useState<ParticipantForm>({
    phone: prefillPhone,
    localDisplayName: ""
  });
  const [sessionForm, setSessionForm] = useState<QuestSessionForm>(
    initialQuestSessionForm
  );
  const [error, setError] = useState("");
  const [participantError, setParticipantError] = useState("");
  const [sessionError, setSessionError] = useState("");
  const [success, setSuccess] = useState("");
  const [attendanceBySessionId, setAttendanceBySessionId] =
    useState<QuestAttendanceState>({});
  const [attendanceErrorBySessionId, setAttendanceErrorBySessionId] =
    useState<QuestAttendanceTextState>({});
  const [attendanceLoadingBySessionId, setAttendanceLoadingBySessionId] =
    useState<QuestAttendanceLoadingState>({});
  const [inviteState, setInviteState] =
    useState<CreateQuestParticipantResponse["inviteState"] | null>(null);
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [isParticipantsModalOpen, setIsParticipantsModalOpen] = useState(false);
  const [isAddStudentModalOpen, setIsAddStudentModalOpen] = useState(false);
  const [isPaymentsModalOpen, setIsPaymentsModalOpen] = useState(false);
  const [isCreateSessionModalOpen, setIsCreateSessionModalOpen] =
    useState(false);
  const [isAdminCancelModalOpen, setIsAdminCancelModalOpen] = useState(false);
  const [adminCancelReason, setAdminCancelReason] = useState("");
  const [expandedSessionId, setExpandedSessionId] = useState("");
  const [questImagePreview, setQuestImagePreview] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isParticipantSubmitting, setIsParticipantSubmitting] = useState(false);
  const [isSessionSubmitting, setIsSessionSubmitting] = useState(false);

  async function loadPage() {
    setIsLoading(true);
    setError("");

    try {
      const verificationResult = await getCoachVerificationStatus(accessToken);
      setVerification(verificationResult);

      if (verificationResult.verification.status !== "APPROVED") {
        setQuest(null);
        setParticipants([]);
        setQuestSessions([]);
        setAttendanceBySessionId({});
        setAttendanceErrorBySessionId({});
        setAttendanceLoadingBySessionId({});
        return;
      }

      const [questResult, participantsResult, sessionsResult] = await Promise.all([
        getCoachQuest(accessToken, questId),
        listQuestParticipants(accessToken, questId),
        listCoachQuestSessions(accessToken, questId, { limit: 50 })
      ]);

      const sortedSessions = sortQuestSessions(sessionsResult.items);

      setQuest(questResult);
      setParticipants(participantsResult.items);
      setQuestSessions(sortedSessions);
      void loadAttendanceForSessions(sortedSessions);
      setForm((current) => ({
        ...current,
        phone: current.phone || prefillPhone
      }));
    } catch (pageError) {
      setError(
        pageError instanceof Error
          ? readFriendlyError(pageError.message)
          : "جزئیات کوئست دریافت نشد."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadPage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, questId]);

  useEffect(() => {
    if (!success) {
      return;
    }

    const timeoutId = window.setTimeout(() => setSuccess(""), 3000);

    return () => window.clearTimeout(timeoutId);
  }, [success]);

  async function refreshQuestAndParticipants() {
    const [questResult, participantsResult, sessionsResult] = await Promise.all([
      getCoachQuest(accessToken, questId),
      listQuestParticipants(accessToken, questId),
      listCoachQuestSessions(accessToken, questId, { limit: 50 })
    ]);

    const sortedSessions = sortQuestSessions(sessionsResult.items);

    setQuest(questResult);
    setParticipants(participantsResult.items);
    setQuestSessions(sortedSessions);
    void loadAttendanceForSessions(sortedSessions);
  }

  async function loadAttendanceForSessions(sessions: CoachQuestSession[]) {
    const sessionIds = sessions.map((session) => session.id);

    if (!sessionIds.length) {
      setAttendanceBySessionId({});
      setAttendanceErrorBySessionId({});
      setAttendanceLoadingBySessionId({});
      return;
    }

    setAttendanceErrorBySessionId({});
    setAttendanceLoadingBySessionId(
      buildSessionRecord(sessionIds, () => true)
    );

    const results = await Promise.allSettled(
      sessions.map((session) => getSessionAttendance(accessToken, session.id))
    );
    const nextAttendance: QuestAttendanceState = {};
    const nextErrors: QuestAttendanceTextState = {};

    results.forEach((result, index) => {
      const sessionId = sessionIds[index];

      if (!sessionId) {
        return;
      }

      if (result.status === "fulfilled") {
        nextAttendance[sessionId] = result.value;
        return;
      }

      nextAttendance[sessionId] = null;
      nextErrors[sessionId] = readAttendanceError(
        result.reason instanceof Error ? result.reason.message : ""
      );
    });

    setAttendanceBySessionId(nextAttendance);
    setAttendanceErrorBySessionId(nextErrors);
    setAttendanceLoadingBySessionId(
      buildSessionRecord(sessionIds, () => false)
    );
  }

  async function submitLifecycleAction(action: "publish" | "close" | "cancel") {
    if (!quest) {
      return;
    }

    setIsSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const updatedQuest =
        action === "publish"
          ? await publishCoachQuest(accessToken, quest.id)
          : action === "close"
            ? await closeCoachQuest(accessToken, quest.id)
            : await cancelCoachQuest(accessToken, quest.id);

      setQuest(updatedQuest);
      setIsStatusModalOpen(false);
      setSuccess(readLifecycleSuccess(action));
    } catch (actionError) {
      setError(
        actionError instanceof Error
          ? readActionError(actionError.message)
          : "تغییر وضعیت کوئست انجام نشد."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleAddParticipant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!quest || !form.phone.trim()) {
      setParticipantError("شماره موبایل لازم است.");
      return;
    }

    setIsParticipantSubmitting(true);
    setParticipantError("");
    setSuccess("");
    setInviteState(null);

    try {
      const result = await addQuestParticipant(accessToken, quest.id, {
        phone: form.phone.trim(),
        localDisplayName: form.localDisplayName.trim() || undefined
      });

      setInviteState(result.inviteState);
      setForm({ phone: "", localDisplayName: "" });
      await refreshQuestAndParticipants();
      setIsAddStudentModalOpen(false);
      setSuccess("دعوت شاگرد ثبت شد.");
    } catch (addError) {
      setParticipantError(
        addError instanceof Error
          ? readParticipantError(addError.message)
          : "افزودن شرکت‌کننده انجام نشد."
      );
    } finally {
      setIsParticipantSubmitting(false);
    }
  }

  function updateSessionForm(field: keyof QuestSessionForm, value: string) {
    setSessionForm((current) => ({ ...current, [field]: value }));
  }

  function handleQuestImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (questImagePreview) {
      URL.revokeObjectURL(questImagePreview);
    }

    setQuestImagePreview(URL.createObjectURL(file));
  }

  function openCreateSessionModal() {
    setSessionError("");
    setIsCreateSessionModalOpen(true);
    setSessionForm((current) => ({
      ...current,
      questParticipantId:
        current.questParticipantId ||
        (eligibleParticipants.length === 1 ? eligibleParticipants[0]?.id ?? "" : ""),
      sessionDate: current.sessionDate || formatTodayPersianDate()
    }));
  }

  function submitPlaceholderAdminCancelRequest() {
    setIsAdminCancelModalOpen(false);
    setAdminCancelReason("");
    setSuccess("درخواست لغو در مرحله بعد به ادمین ارسال می‌شود.");
  }

  async function handleCreateQuestSession(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!quest) {
      return;
    }

    const validationError = validateQuestSessionForm(sessionForm);

    if (validationError) {
      setSessionError(validationError);
      return;
    }

    const dateTimes = buildQuestSessionDateTimes(sessionForm);

    if (!dateTimes.ok) {
      setSessionError(dateTimes.error);
      return;
    }

    setIsSessionSubmitting(true);
    setSessionError("");
    setSuccess("");

    try {
      await createCoachQuestSession(accessToken, quest.id, {
        questParticipantId: sessionForm.questParticipantId,
        startsAt: dateTimes.startsAt.toISOString(),
        endsAt: dateTimes.endsAt.toISOString(),
        coachNote: sessionForm.coachNote.trim() || undefined
      });
      setSessionForm(initialQuestSessionForm);
      await refreshQuestAndParticipants();
      setIsCreateSessionModalOpen(false);
      setSuccess("جلسه کوئست با موفقیت ساخته شد.");
    } catch (createError) {
      setSessionError(
        createError instanceof Error
          ? readQuestSessionError(createError.message)
          : "ساخت جلسه کوئست انجام نشد. دوباره تلاش کن."
      );
    } finally {
      setIsSessionSubmitting(false);
    }
  }

  const isApproved = verification?.verification.status === "APPROVED";
  const eligibleParticipants = quest
    ? participants.filter((participant) =>
        isEligibleQuestSessionParticipant(participant, quest)
      )
    : [];
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        kicker="کوئست"
        title={quest?.title || "جزئیات کوئست"}
        description="نمای عملیاتی کوئست، ورزشکاران و جلسه‌ها."
        action={
          <Link className="text-ql-body font-medium text-secondary" href="/coach/quests">
            بازگشت
          </Link>
        }
      />

      <FloatingSuccessToast message={success} onClear={() => setSuccess("")} />

      {isLoading ? (
        <div className="grid gap-3">
          <LoadingSkeleton />
          <LoadingSkeleton className="h-44 w-full" />
          <LoadingSkeleton className="h-32 w-full" />
        </div>
      ) : null}

      {!isLoading && error && !quest ? (
        <ErrorState
          action={<Button onClick={() => void loadPage()}>تلاش دوباره</Button>}
          description={error}
          title="خطا"
        />
      ) : null}

      {!isLoading && !error && verification && !isApproved ? (
        <VerificationLockedState verification={verification} />
      ) : null}

      {!isLoading && isApproved && quest ? (
        <>
          {error ? <Toast description={error} title="خطا" tone="danger" /> : null}
          <QuestImagePicker
            fileInputRef={fileInputRef}
            previewUrl={questImagePreview}
            onChange={handleQuestImageChange}
            onPick={() => fileInputRef.current?.click()}
          />
          <QuestActionGrid
            activeCount={quest.activeParticipantCount}
            participantCount={participants.length}
            quest={quest}
            onAddStudent={() => setIsAddStudentModalOpen(true)}
            onParticipants={() => setIsParticipantsModalOpen(true)}
            onPayments={() => setIsPaymentsModalOpen(true)}
            onStatus={() => setIsStatusModalOpen(true)}
          />
          <CreateSessionBar onClick={openCreateSessionModal} />
          <QuestSessionsList
            expandedSessionId={expandedSessionId}
            quest={quest}
            sessions={questSessions}
            onToggleSession={(sessionId) =>
              setExpandedSessionId((current) =>
                current === sessionId ? "" : sessionId
              )
            }
          />
        </>
      ) : null}

      {quest ? (
        <>
          <QuestStatusModal
            isSubmitting={isSubmitting}
            open={isStatusModalOpen}
            quest={quest}
            onAdminCancel={() => {
              setIsStatusModalOpen(false);
              setIsAdminCancelModalOpen(true);
            }}
            onBack={() => setIsStatusModalOpen(false)}
            onLifecycleAction={(action) => void submitLifecycleAction(action)}
          />
          <ParticipantsModal
            open={isParticipantsModalOpen}
            participants={participants}
            quest={quest}
            onBack={() => setIsParticipantsModalOpen(false)}
          />
          <AddStudentModal
            form={form}
            inviteState={inviteState}
            isSubmitting={isParticipantSubmitting}
            open={isAddStudentModalOpen}
            participantError={participantError}
            onBack={() => setIsAddStudentModalOpen(false)}
            onChange={setForm}
            onSubmit={handleAddParticipant}
          />
          <PaymentsPlaceholderModal
            open={isPaymentsModalOpen}
            onBack={() => setIsPaymentsModalOpen(false)}
          />
          <CreateQuestSessionModal
            eligibleParticipants={eligibleParticipants}
            form={sessionForm}
            isSubmitting={isSessionSubmitting}
            open={isCreateSessionModalOpen}
            quest={quest}
            sessionError={sessionError}
            onBack={() => setIsCreateSessionModalOpen(false)}
            onChange={updateSessionForm}
            onSubmit={handleCreateQuestSession}
          />
          <AdminCancelRequestModal
            reason={adminCancelReason}
            open={isAdminCancelModalOpen}
            onBack={() => setIsAdminCancelModalOpen(false)}
            onReasonChange={setAdminCancelReason}
            onSubmit={submitPlaceholderAdminCancelRequest}
          />
        </>
      ) : null}

    </div>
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

function Modal({
  children,
  className = "",
  description,
  footer,
  onBack,
  open,
  title
}: {
  children?: ReactNode;
  className?: string;
  description?: string;
  footer?: ReactNode;
  onBack?: () => void;
  open: boolean;
  title: string;
}) {
  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-slate-950/70 p-page backdrop-blur-md"
      role="presentation"
      onClick={onBack}
    >
      <section
        aria-modal="true"
        className={`max-h-[calc(100dvh-32px)] w-full max-w-[420px] overflow-y-auto rounded-card border border-border bg-surface p-card text-right shadow-surface ${className}`}
        dir="rtl"
        role="dialog"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="grid gap-2">
          <h2 className="text-ql-subtitle font-semibold text-foreground">
            {title}
          </h2>
          {description ? (
            <p className="text-ql-body leading-relaxed text-secondary">
              {description}
            </p>
          ) : null}
        </div>
        {children ? <div className="mt-4">{children}</div> : null}
        {footer ? <div className="mt-5">{footer}</div> : null}
      </section>
    </div>
  );
}

function QuestImagePicker({
  fileInputRef,
  onChange,
  onPick,
  previewUrl
}: {
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onPick: () => void;
  previewUrl: string;
}) {
  return (
    <section className="grid gap-2">
      <button
        className="relative min-h-52 overflow-hidden rounded-card border border-dashed border-border bg-surface-soft text-center shadow-soft"
        onClick={onPick}
        type="button"
      >
        {previewUrl ? (
          <span
            aria-hidden="true"
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${previewUrl})` }}
          />
        ) : (
          <span className="absolute inset-0 grid place-items-center px-6">
            <span>
              <span className="block text-4xl font-semibold text-action">+</span>
              <span className="mt-3 block text-ql-body font-semibold text-foreground">
                یک عکس برای این دوره انتخاب کنید.
              </span>
            </span>
          </span>
        )}
      </button>
      <input
        ref={fileInputRef}
        accept="image/*"
        className="hidden"
        type="file"
        onChange={onChange}
      />
      <p className="text-ql-meta text-muted">
        ذخیره‌سازی عکس در مرحله بعد فعال می‌شود.
      </p>
    </section>
  );
}

function QuestActionGrid({
  activeCount,
  onAddStudent,
  onParticipants,
  onPayments,
  onStatus,
  participantCount,
  quest
}: {
  activeCount: number;
  onAddStudent: () => void;
  onParticipants: () => void;
  onPayments: () => void;
  onStatus: () => void;
  participantCount: number;
  quest: CoachQuest;
}) {
  const displayCount = activeCount || participantCount;

  return (
    <section className="grid grid-cols-4 gap-2">
      <ActionTile
        icon="status"
        title="وضعیت"
        value={statusLabels[quest.status]}
        onClick={onStatus}
      >
        <span className="sr-only">وضعیت کوئست</span>
      </ActionTile>
      <ActionTile
        icon="users"
        title="ورزشکاران"
        value={`${toPersianNumber(displayCount)} نفر`}
        onClick={onParticipants}
      >
        <span className="sr-only">ورزشکاران</span>
      </ActionTile>
      <ActionTile
        icon="add"
        title="افزودن"
        value="شاگرد"
        onClick={onAddStudent}
      >
        <span className="sr-only">افزودن شاگرد</span>
      </ActionTile>
      <ActionTile
        icon="payments"
        title="پرداخت‌ها"
        value="بعدی"
        onClick={onPayments}
      >
        <span className="sr-only">وضعیت پرداخت‌ها</span>
      </ActionTile>
    </section>
  );
}

type ActionTileIcon = "status" | "users" | "add" | "payments";

function ActionTile({
  children,
  icon,
  onClick,
  title,
  value
}: {
  children: ReactNode;
  icon: ActionTileIcon;
  onClick: () => void;
  title: string;
  value: string;
}) {
  return (
    <button
      className="flex h-24 min-w-0 flex-col items-center justify-center gap-2 rounded-control border border-border bg-surface px-1.5 py-2.5 text-center shadow-soft transition-colors hover:border-action/40 active:scale-[0.99]"
      onClick={onClick}
      type="button"
    >
      <span className="grid size-8 place-items-center rounded-full bg-action/10 text-action">
        <ActionIcon name={icon} />
      </span>
      <span className="text-[11px] font-semibold leading-none text-foreground">
        {title}
      </span>
      <span className="max-w-full truncate text-[10px] leading-none text-muted">
        {value}
      </span>
      {children}
    </button>
  );
}

function ActionIcon({ name }: { name: ActionTileIcon }) {
  const commonProps = {
    className: "size-5",
    fill: "none",
    stroke: "currentColor",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    strokeWidth: 2,
    viewBox: "0 0 24 24"
  };

  if (name === "status") {
    return (
      <svg aria-hidden="true" {...commonProps}>
        <path d="M12 3 19 6v5c0 4.4-2.7 8.4-7 10-4.3-1.6-7-5.6-7-10V6l7-3Z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    );
  }

  if (name === "users") {
    return (
      <svg aria-hidden="true" {...commonProps}>
        <path d="M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2" />
        <circle cx="9.5" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.9" />
        <path d="M16 3.1a4 4 0 0 1 0 7.8" />
      </svg>
    );
  }

  if (name === "add") {
    return (
      <svg aria-hidden="true" {...commonProps}>
        <path d="M15 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="8.5" cy="7" r="4" />
        <path d="M19 8v6" />
        <path d="M16 11h6" />
      </svg>
    );
  }

  return (
    <svg aria-hidden="true" {...commonProps}>
      <rect height="14" rx="2" width="20" x="2" y="5" />
      <path d="M2 10h20" />
      <path d="M6 15h4" />
    </svg>
  );
}

function CreateSessionBar({ onClick }: { onClick: () => void }) {
  return (
    <button
      className="flex min-h-control w-full items-center justify-center rounded-card border border-action/20 bg-action px-card py-3 text-ql-body font-semibold text-white shadow-surface"
      onClick={onClick}
      type="button"
    >
      ساخت جلسه
    </button>
  );
}

function QuestStatusModal({
  isSubmitting,
  onAdminCancel,
  onBack,
  onLifecycleAction,
  open,
  quest
}: {
  isSubmitting: boolean;
  onAdminCancel: () => void;
  onBack: () => void;
  onLifecycleAction: (action: "publish" | "close" | "cancel") => void;
  open: boolean;
  quest: CoachQuest;
}) {
  const hasActiveParticipants = quest.activeParticipantCount > 0;

  return (
    <Modal
      description={readQuestStatusDescription(quest)}
      footer={
        <div className="grid gap-3">
          {quest.status === "DRAFT" ? (
            <>
              <Button
                disabled={isSubmitting}
                onClick={() => onLifecycleAction("publish")}
              >
                انتشار کوئست
              </Button>
              <Button disabled variant="secondary">
                پاک کردن پیش‌نویس
              </Button>
              <p className="text-ql-meta text-muted">
                حذف پیش‌نویس در مرحله بعد فعال می‌شود.
              </p>
            </>
          ) : null}

          {quest.status === "PUBLISHED" && !hasActiveParticipants ? (
            <>
              <Button
                disabled={isSubmitting}
                variant="danger"
                onClick={() => onLifecycleAction("cancel")}
              >
                لغو کوئست
              </Button>
              <Button disabled variant="secondary">
                پاک کردن کوئست
              </Button>
              <p className="text-ql-meta text-muted">
                پاک کردن کوئست در مرحله بعد فعال می‌شود.
              </p>
            </>
          ) : null}

          {quest.status === "PUBLISHED" && hasActiveParticipants ? (
            <>
              <Button disabled>شروع کوئست</Button>
              <p className="text-ql-meta text-muted">
                شروع رسمی کوئست در مرحله بعد فعال می‌شود.
              </p>
              <Button variant="danger" onClick={onAdminCancel}>
                لغو کوئست
              </Button>
            </>
          ) : null}

          {quest.status === "ACTIVE" ? (
            <>
              <Button
                disabled={isSubmitting}
                variant="secondary"
                onClick={() => onLifecycleAction("close")}
              >
                بستن کوئست
              </Button>
              <Button
                disabled={isSubmitting}
                variant="danger"
                onClick={() => onLifecycleAction("cancel")}
              >
                لغو کوئست
              </Button>
            </>
          ) : null}

          <Button disabled={isSubmitting} variant="secondary" onClick={onBack}>
            برگشت
          </Button>
        </div>
      }
      onBack={onBack}
      open={open}
      title="وضعیت کوئست"
    >
      <Badge tone={statusTones[quest.status]}>{statusLabels[quest.status]}</Badge>
    </Modal>
  );
}

function AdminCancelRequestModal({
  onBack,
  onReasonChange,
  onSubmit,
  open,
  reason
}: {
  onBack: () => void;
  onReasonChange: (value: string) => void;
  onSubmit: () => void;
  open: boolean;
  reason: string;
}) {
  return (
    <Modal
      description="این کوئست ورزشکار فعال دارد. لغو آن باید با توضیح مربی و بررسی ادمین انجام شود."
      footer={
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={onBack}>
            برگشت
          </Button>
          <Button onClick={onSubmit}>ارسال برای بررسی</Button>
        </div>
      }
      onBack={onBack}
      open={open}
      title="درخواست لغو کوئست"
    >
      <label className="grid gap-2">
        <span className="text-ql-body font-medium text-foreground">
          علت لغو کوئست را بنویس.
        </span>
        <Textarea
          maxLength={500}
          value={reason}
          onChange={(event) => onReasonChange(event.target.value)}
        />
        <span className="text-left text-ql-meta text-muted" dir="ltr">
          {reason.length}/500
        </span>
      </label>
    </Modal>
  );
}

function ParticipantsModal({
  onBack,
  open,
  participants,
  quest
}: {
  onBack: () => void;
  open: boolean;
  participants: QuestParticipant[];
  quest: CoachQuest;
}) {
  return (
    <Modal
      footer={<Button variant="secondary" onClick={onBack}>برگشت</Button>}
      onBack={onBack}
      open={open}
      title="ورزشکاران"
    >
      <div className="grid gap-2">
        <p className="text-ql-meta text-muted">
          {toPersianNumber(quest.activeParticipantCount || participants.length)} شاگرد
        </p>
        {participants.length ? (
          participants.map((participant) => (
            <div
              className="rounded-control border border-border bg-surface-soft px-3 py-2"
              key={participant.id}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-ql-body font-semibold text-foreground">
                    {readParticipantDisplayName(participant)}
                  </p>
                  <p className="mt-1 text-ql-meta text-muted" dir="ltr">
                    {participant.phone}
                  </p>
                </div>
                <Badge tone={participant.status === "ACTIVE" ? "success" : "warning"}>
                  {participantStatusLabels[participant.status]}
                </Badge>
              </div>
            </div>
          ))
        ) : (
          <p className="rounded-control border border-border bg-surface-soft px-3 py-3 text-center text-ql-body text-secondary">
            شاگردی ثبت نشده است.
          </p>
        )}
      </div>
    </Modal>
  );
}

function AddStudentModal({
  form,
  inviteState,
  isSubmitting,
  onBack,
  onChange,
  onSubmit,
  open,
  participantError
}: {
  form: ParticipantForm;
  inviteState: CreateQuestParticipantResponse["inviteState"] | null;
  isSubmitting: boolean;
  onBack: () => void;
  onChange: (form: ParticipantForm) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  open: boolean;
  participantError: string;
}) {
  return (
    <Modal onBack={onBack} open={open} title="افزودن شاگرد">
      <form className="grid gap-3" onSubmit={onSubmit}>
        <Field
          helper="اگر ورزشکار داخل اکوسیستم باشد، دعوت داخل برنامه ارسال می‌شود. اگر نباشد، دعوت ثبت‌نام در مرحله بعد از طریق پیامک فعال می‌شود."
          label="شماره موبایل ورزشکار"
        >
          <Input
            dir="ltr"
            inputMode="tel"
            value={form.phone}
            onChange={(event) => onChange({ ...form, phone: event.target.value })}
          />
        </Field>
        <Field label="نام نمایشی اختیاری">
          <Input
            value={form.localDisplayName}
            onChange={(event) =>
              onChange({ ...form, localDisplayName: event.target.value })
            }
          />
        </Field>
        {participantError ? (
          <p className="rounded-control border border-danger/20 bg-danger/5 px-3 py-2 text-ql-meta text-danger">
            {participantError}
          </p>
        ) : null}
        {inviteState ? (
          <p className="rounded-control border border-success/20 bg-success/5 px-3 py-2 text-ql-meta text-success">
            {inviteStateLabels[inviteState]}
          </p>
        ) : null}
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={onBack} type="button">
            برگشت
          </Button>
          <Button disabled={isSubmitting || !form.phone.trim()} type="submit">
            {isSubmitting ? "در حال ثبت..." : "افزودن شاگرد"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function PaymentsPlaceholderModal({
  onBack,
  open
}: {
  onBack: () => void;
  open: boolean;
}) {
  return (
    <Modal
      description="جزئیات پرداخت هر شاگرد بعد از تکمیل تسک پرداخت‌ها اینجا نمایش داده می‌شود."
      footer={<Button variant="secondary" onClick={onBack}>برگشت</Button>}
      onBack={onBack}
      open={open}
      title="وضعیت پرداخت‌ها"
    />
  );
}

function CreateQuestSessionModal({
  eligibleParticipants,
  form,
  isSubmitting,
  onBack,
  onChange,
  onSubmit,
  open,
  quest,
  sessionError
}: {
  eligibleParticipants: QuestParticipant[];
  form: QuestSessionForm;
  isSubmitting: boolean;
  onBack: () => void;
  onChange: (field: keyof QuestSessionForm, value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  open: boolean;
  quest: CoachQuest;
  sessionError: string;
}) {
  const isCreateDisabled = !eligibleParticipants.length || isQuestTerminal(quest);
  const shouldShowParticipantSelect = eligibleParticipants.length !== 1;
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [calendarView, setCalendarView] = useState(() =>
    readJalaliCalendarParts(form.sessionDate)
  );

  useEffect(() => {
    if (open) {
      setCalendarView(readJalaliCalendarParts(form.sessionDate));
      setIsCalendarOpen(false);
    }
  }, [form.sessionDate, open]);

  return (
    <Modal onBack={onBack} open={open} title="ساخت جلسه">
      <form className="grid gap-3" onSubmit={onSubmit}>
        <p className="rounded-control border border-border bg-surface-soft px-3 py-2 text-ql-meta text-secondary">
          ساخت جلسه گروهی برای همه شرکت‌کننده‌ها در مرحله بعد تکمیل می‌شود.
        </p>
        {shouldShowParticipantSelect ? (
          <Field label="شرکت‌کننده">
            <select
              className="min-h-control w-full rounded-control border border-border bg-surface px-3 text-right text-ql-body text-foreground shadow-soft outline-none transition-colors focus:border-action disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isCreateDisabled}
              value={form.questParticipantId}
              onChange={(event) => onChange("questParticipantId", event.target.value)}
            >
              <option value="">انتخاب شرکت‌کننده</option>
              {eligibleParticipants.map((participant) => (
                <option key={participant.id} value={participant.id}>
                  {readParticipantDisplayName(participant)}
                </option>
              ))}
            </select>
          </Field>
        ) : null}
        <Field label="تاریخ">
          <div className="relative grid grid-cols-[1fr_auto] gap-2">
            <Input
              dir="ltr"
              disabled={isCreateDisabled}
              inputMode="numeric"
              value={form.sessionDate}
              onChange={(event) => onChange("sessionDate", event.target.value)}
            />
            <button
              aria-label="انتخاب تاریخ"
              className="grid min-h-control w-11 place-items-center rounded-control border border-border bg-surface text-ql-body shadow-soft disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isCreateDisabled}
              onClick={() => {
                setCalendarView(readJalaliCalendarParts(form.sessionDate));
                setIsCalendarOpen((current) => !current);
              }}
              type="button"
            >
              <CalendarIcon />
            </button>
            {isCalendarOpen ? (
              <JalaliCalendarPopover
                month={calendarView.month}
                year={calendarView.year}
                onMonthChange={(month) =>
                  setCalendarView((current) => ({ ...current, month }))
                }
                onSelectDay={(day) => {
                  onChange(
                    "sessionDate",
                    formatJalaliDateInput(calendarView.year, calendarView.month, day)
                  );
                  setIsCalendarOpen(false);
                }}
                onYearChange={(year) =>
                  setCalendarView((current) => ({ ...current, year }))
                }
              />
            ) : null}
          </div>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="زمان شروع">
            <Input
              dir="ltr"
              disabled={isCreateDisabled}
              type="time"
              value={form.startsAtTime}
              onChange={(event) => onChange("startsAtTime", event.target.value)}
            />
          </Field>
          <Field label="زمان پایان">
            <Input
              dir="ltr"
              disabled={isCreateDisabled}
              type="time"
              value={form.endsAtTime}
              onChange={(event) => onChange("endsAtTime", event.target.value)}
            />
          </Field>
        </div>
        <Field
          helper="ذخیره مکان جلسه در مرحله بعد کامل می‌شود."
          label="مکان جلسه"
        >
          <Input
            disabled={isCreateDisabled}
            value={form.locationText}
            onChange={(event) => onChange("locationText", event.target.value)}
          />
        </Field>
        <Field label="ملاحظات این جلسه">
          <Textarea
            disabled={isCreateDisabled}
            maxLength={1000}
            value={form.coachNote}
            onChange={(event) => onChange("coachNote", event.target.value)}
          />
          <span className="text-ql-meta text-muted">
            {form.coachNote.length}/1000
          </span>
        </Field>
        {sessionError ? (
          <p className="rounded-control border border-danger/20 bg-danger/5 px-3 py-2 text-ql-meta text-danger">
            {sessionError}
          </p>
        ) : null}
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={onBack} type="button">
            برگشت
          </Button>
          <Button disabled={isSubmitting || isCreateDisabled} type="submit">
            {isSubmitting ? "در حال ساخت..." : "ساخت جلسه کوئست"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

const persianMonthNames = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند"
];

function CalendarIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-5 text-action"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      viewBox="0 0 24 24"
    >
      <rect height="18" rx="2" width="18" x="3" y="4" />
      <path d="M16 2v4" />
      <path d="M8 2v4" />
      <path d="M3 10h18" />
      <path d="M8 14h.01" />
      <path d="M12 14h.01" />
      <path d="M16 14h.01" />
      <path d="M8 18h.01" />
      <path d="M12 18h.01" />
    </svg>
  );
}

function JalaliCalendarPopover({
  month,
  onMonthChange,
  onSelectDay,
  onYearChange,
  year
}: {
  month: number;
  onMonthChange: (month: number) => void;
  onSelectDay: (day: number) => void;
  onYearChange: (year: number) => void;
  year: number;
}) {
  const yearOptions = Array.from({ length: 7 }, (_, index) => year - 3 + index);
  const days = Array.from(
    { length: getJalaliMonthLength(year, month) },
    (_, index) => index + 1
  );

  return (
    <div
      className="absolute left-0 right-0 top-[calc(100%+8px)] z-20 rounded-card border border-border bg-surface p-3 shadow-surface"
      onClick={(event) => event.stopPropagation()}
    >
      <div className="grid grid-cols-2 gap-2">
        <select
          className="min-h-10 rounded-control border border-border bg-surface px-2 text-center text-ql-meta text-foreground"
          value={year}
          onChange={(event) => onYearChange(Number(event.target.value))}
        >
          {yearOptions.map((optionYear) => (
            <option key={optionYear} value={optionYear}>
              {toPersianNumber(optionYear)}
            </option>
          ))}
        </select>
        <select
          className="min-h-10 rounded-control border border-border bg-surface px-2 text-center text-ql-meta text-foreground"
          value={month}
          onChange={(event) => onMonthChange(Number(event.target.value))}
        >
          {persianMonthNames.map((monthName, index) => (
            <option key={monthName} value={index + 1}>
              {monthName}
            </option>
          ))}
        </select>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1">
        {days.map((day) => (
          <button
            className="grid min-h-9 place-items-center rounded-control text-ql-meta font-medium text-foreground transition-colors hover:bg-action/10 hover:text-action"
            key={day}
            onClick={() => onSelectDay(day)}
            type="button"
          >
            {toPersianNumber(day)}
          </button>
        ))}
      </div>
    </div>
  );
}

function QuestSessionsList({
  expandedSessionId,
  onToggleSession,
  quest,
  sessions
}: {
  expandedSessionId: string;
  onToggleSession: (sessionId: string) => void;
  quest: CoachQuest;
  sessions: CoachQuestSession[];
}) {
  const sortedSessions = sortQuestSessions(sessions);

  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <p className="text-ql-card-title text-foreground">جلسه‌های کوئست</p>
        <Badge tone="accent">{toPersianNumber(sessions.length)} جلسه</Badge>
      </div>
      <div className="mt-4 grid gap-3">
        {sortedSessions.length ? (
          sortedSessions.map((session, index) => (
            <div
              className="rounded-control border border-border bg-surface-soft p-3 shadow-soft transition-colors hover:border-action/35 hover:bg-surface"
              key={session.id}
            >
              <button
                aria-expanded={expandedSessionId === session.id}
                className="block w-full text-right active:scale-[0.995]"
                onClick={() => onToggleSession(session.id)}
                type="button"
              >
                <p className="pb-2 text-center text-ql-meta font-semibold text-action">
                  جلسه {toPersianNumber(index + 1)}
                </p>
                <div className="border-t border-border/70 pt-3">
                  <div className="grid grid-cols-3 text-center">
                    <SessionListCell label="تاریخ و زمان">
                      <span className="block">{formatDate(session.startsAt)}</span>
                      <span className="mt-1 block" dir="ltr">
                        {formatTime(session.startsAt)}
                      </span>
                    </SessionListCell>
                    <SessionListCell label="مکان جلسه">
                      <span>ثبت نشده</span>
                    </SessionListCell>
                    <SessionListCell label="وضعیت جلسه" isLast>
                      <span className="inline-flex justify-center">
                        <Badge tone={sessionStatusTones[session.status]}>
                          {sessionStatusLabels[session.status]}
                        </Badge>
                      </span>
                    </SessionListCell>
                  </div>
                </div>
              </button>

              {expandedSessionId === session.id ? (
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border/70 pt-3">
                  <Link
                    className="inline-flex min-h-10 items-center justify-center rounded-control bg-action px-3 text-ql-meta font-semibold text-white shadow-soft"
                    href={`/coach/quests/${quest.id}/sessions/${session.id}`}
                  >
                    جزئیات جلسه
                  </Link>
                  <Button disabled size="sm" variant="secondary">
                    گزارش‌گیری
                    <span className="mr-1 text-[10px] font-normal">بعدی</span>
                  </Button>
                </div>
              ) : null}
            </div>
          ))
        ) : (
          <p className="rounded-control border border-border bg-surface-soft px-3 py-3 text-center text-ql-body text-secondary">
            جلسه‌ای برای این کوئست ثبت نشده است.
          </p>
        )}
      </div>
    </Card>
  );
}

function SessionListCell({
  children,
  isLast = false,
  label
}: {
  children: ReactNode;
  isLast?: boolean;
  label: string;
}) {
  return (
    <div
      className={[
        "flex min-h-16 min-w-0 flex-col items-center justify-center px-2",
        isLast ? "" : "border-l border-border/70"
      ].join(" ")}
    >
      <p className="text-ql-meta text-muted">{label}</p>
      <p className="mt-1 flex min-h-9 items-center justify-center text-ql-meta font-semibold text-foreground">
        {children}
      </p>
    </div>
  );
}

function QuestOverviewCard({ quest }: { quest: CoachQuest }) {
  return (
    <Card className="border-priority/10 bg-priority text-white shadow-surface">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-ql-meta text-white/68">{readVisibilityLabel(quest.visibility)}</p>
          <h2 className="mt-2 font-heading text-xl font-bold text-white">
            {quest.title}
          </h2>
          <p className="mt-1 text-ql-body text-white/72">
            {quest.sportDiscipline.nameFa}
          </p>
        </div>
        <Badge tone={statusTones[quest.status]}>
          {statusLabels[quest.status]}
        </Badge>
      </div>

      <div className="mt-5 grid gap-3">
        <DarkInfoLine label="ظرفیت" value={readCapacity(quest)} />
        <DarkInfoLine
          label="شرکت‌کننده فعال"
          value={toPersianNumber(quest.activeParticipantCount)}
        />
        <DarkInfoLine label="قیمت" value={formatPrice(quest)} />
        <DarkInfoLine label="زمان" value={formatDateRange(quest)} />
        <DarkInfoLine label="محل" value={quest.locationText || "ثبت نشده"} />
      </div>

      {quest.summary || quest.description ? (
        <p className="mt-4 whitespace-pre-line rounded-control bg-white/8 p-3 text-ql-body text-white/78">
          {quest.summary || quest.description}
        </p>
      ) : null}
    </Card>
  );
}

function LifecycleActionsCard({
  onAction,
  quest
}: {
  onAction: (action: "publish" | "close" | "cancel") => void;
  quest: CoachQuest;
}) {
  const actions = readLifecycleActions(quest.status);

  return (
    <Card>
      <p className="text-ql-card-title text-foreground">وضعیت کوئست</p>
      {actions.length ? (
        <div className="mt-4 grid gap-2">
          {actions.map((action) => (
            <Button
              key={action}
              variant={action === "cancel" ? "danger" : "secondary"}
              onClick={() => onAction(action)}
            >
              {readLifecycleLabel(action)}
            </Button>
          ))}
        </div>
      ) : (
        <p className="mt-3 rounded-control border border-border bg-surface-soft px-3 py-2 text-ql-body text-secondary">
          این وضعیت نهایی است و تغییر دستی دیگری ندارد.
        </p>
      )}
    </Card>
  );
}

function ParticipantsCard({
  form,
  inviteState,
  isSubmitting,
  onAction,
  onChange,
  onSubmit,
  participantError,
  participants,
  quest
}: {
  form: ParticipantForm;
  inviteState: CreateQuestParticipantResponse["inviteState"] | null;
  isSubmitting: boolean;
  onAction: (participant: QuestParticipant, action: "activate" | "cancel") => void;
  onChange: (form: ParticipantForm) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  participantError: string;
  participants: QuestParticipant[];
  quest: CoachQuest;
}) {
  const isTerminal =
    quest.status === "CLOSED" ||
    quest.status === "CANCELLED" ||
    quest.status === "COMPLETED";

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-ql-card-title text-foreground">شرکت‌کننده‌ها</p>
          <p className="mt-1 text-ql-body text-secondary">
            فعلا پیامک یا اعلان ارسال نمی‌شود؛ این فقط متادیتای دعوت است.
          </p>
        </div>
        <Badge tone="success">
          {toPersianNumber(quest.activeParticipantCount)} فعال
        </Badge>
      </div>

      {participantError ? (
        <Toast
          className="mt-3"
          description={participantError}
          title="خطا"
          tone="danger"
        />
      ) : null}

      {inviteState ? (
        <Toast
          className="mt-3"
          description={inviteStateLabels[inviteState]}
          title="دعوت ثبت شد"
          tone="success"
        />
      ) : null}

      <form className="mt-4 grid gap-3" onSubmit={onSubmit}>
        <Input
          dir="ltr"
          disabled={isTerminal}
          inputMode="tel"
          placeholder="شماره موبایل"
          value={form.phone}
          onChange={(event) =>
            onChange({ ...form, phone: event.target.value })
          }
        />
        <Input
          disabled={isTerminal}
          placeholder="نام نمایشی اختیاری"
          value={form.localDisplayName}
          onChange={(event) =>
            onChange({ ...form, localDisplayName: event.target.value })
          }
        />
        <Button disabled={isSubmitting || isTerminal} type="submit">
          {isSubmitting ? "در حال افزودن..." : "افزودن شرکت‌کننده"}
        </Button>
      </form>

      <div className="mt-4 grid gap-3">
        {participants.length ? (
          participants.map((participant) => (
            <ParticipantItem
              isSubmitting={isSubmitting}
              key={participant.id}
              participant={participant}
              quest={quest}
              onAction={onAction}
            />
          ))
        ) : (
          <p className="rounded-control border border-border bg-surface-soft px-3 py-3 text-center text-ql-body text-secondary">
            شرکت‌کننده‌ای ثبت نشده است.
          </p>
        )}
      </div>
    </Card>
  );
}

function ParticipantItem({
  isSubmitting,
  onAction,
  participant,
  quest
}: {
  isSubmitting: boolean;
  onAction: (participant: QuestParticipant, action: "activate" | "cancel") => void;
  participant: QuestParticipant;
  quest: CoachQuest;
}) {
  const isTerminalQuest =
    quest.status === "CLOSED" ||
    quest.status === "CANCELLED" ||
    quest.status === "COMPLETED";
  const canActivate = !isTerminalQuest && participant.status !== "ACTIVE";
  const canCancel =
    !isTerminalQuest &&
    participant.status !== "CANCELLED" &&
    participant.status !== "REJECTED";

  return (
    <div className="rounded-control border border-border/70 bg-surface-soft p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-ql-body font-semibold text-foreground">
            {participant.localDisplayName ||
              participant.athleteUser?.displayName ||
              participant.athleteProfile?.publicName ||
              "شرکت‌کننده"}
          </p>
          <p className="mt-1 text-ql-meta text-secondary" dir="ltr">
            {participant.phone}
          </p>
        </div>
        <Badge tone={participant.status === "ACTIVE" ? "success" : "warning"}>
          {participantStatusLabels[participant.status]}
        </Badge>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Badge tone="neutral">{paymentStatusLabels[participant.paymentStatus]}</Badge>
        {participant.relationship ? (
          <Badge tone="accent">رابطه فعال</Badge>
        ) : participant.athleteUser ? (
          <Badge tone="neutral">کاربر موجود</Badge>
        ) : (
          <Badge tone="neutral">فقط شماره</Badge>
        )}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button
          disabled={!canActivate || isSubmitting}
          size="sm"
          variant="secondary"
          onClick={() => onAction(participant, "activate")}
        >
          فعال‌سازی آزمایشی
        </Button>
        <Button
          disabled={!canCancel || isSubmitting}
          size="sm"
          variant="danger"
          onClick={() => onAction(participant, "cancel")}
        >
          لغو
        </Button>
      </div>
    </div>
  );
}

function QuestSessionsCard({
  attendanceBySessionId,
  attendanceErrorBySessionId,
  attendanceLoadingBySessionId,
  eligibleParticipants,
  form,
  isSubmitting,
  onChange,
  onSubmit,
  participants,
  quest,
  sessionError,
  sessions
}: {
  attendanceBySessionId: QuestAttendanceState;
  attendanceErrorBySessionId: QuestAttendanceTextState;
  attendanceLoadingBySessionId: QuestAttendanceLoadingState;
  eligibleParticipants: QuestParticipant[];
  form: QuestSessionForm;
  isSubmitting: boolean;
  onChange: (field: keyof QuestSessionForm, value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  participants: QuestParticipant[];
  quest: CoachQuest;
  sessionError: string;
  sessions: CoachQuestSession[];
}) {
  const isCreateDisabled = !eligibleParticipants.length || isQuestTerminal(quest);

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-ql-card-title text-foreground">جلسه‌های کوئست</p>
          <p className="mt-1 text-ql-body text-secondary">
            ساخت جلسه کوئست برای شرکت‌کننده‌های فعال.
          </p>
        </div>
        <Badge tone="accent">{toPersianNumber(sessions.length)} جلسه</Badge>
      </div>

      {sessionError ? (
        <Toast
          className="mt-3"
          description={sessionError}
          title="خطا"
          tone="danger"
        />
      ) : null}

      {!eligibleParticipants.length ? (
        <p className="mt-4 rounded-control border border-border bg-surface-soft px-3 py-3 text-ql-body text-secondary">
          برای ساخت جلسه، حداقل یک شرکت‌کننده فعال لازم است.
        </p>
      ) : null}

      <form className="mt-4 grid gap-3" onSubmit={onSubmit}>
        <Field label="شرکت‌کننده">
          <select
            className="min-h-control w-full rounded-control border border-border bg-surface px-3 text-right text-ql-body text-foreground shadow-soft outline-none transition-colors focus:border-action disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isCreateDisabled}
            value={form.questParticipantId}
            onChange={(event) =>
              onChange("questParticipantId", event.target.value)
            }
          >
            <option value="">انتخاب شرکت‌کننده</option>
            {eligibleParticipants.map((participant) => (
              <option key={participant.id} value={participant.id}>
                {readParticipantDisplayName(participant)}
              </option>
            ))}
          </select>
        </Field>

        <Field
          helper="تاریخ را به شمسی وارد کن؛ مثال: ۱۴۰۳/۱۲/۱۰"
          label="تاریخ جلسه"
        >
          <Input
            dir="ltr"
            disabled={isCreateDisabled}
            inputMode="numeric"
            placeholder="مثلاً ۱۴۰۳/۱۲/۱۰"
            type="text"
            value={form.sessionDate}
            onChange={(event) => onChange("sessionDate", event.target.value)}
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="زمان شروع">
            <Input
              dir="ltr"
              disabled={isCreateDisabled}
              type="time"
              value={form.startsAtTime}
              onChange={(event) =>
                onChange("startsAtTime", event.target.value)
              }
            />
          </Field>
          <Field label="زمان پایان">
            <Input
              dir="ltr"
              disabled={isCreateDisabled}
              type="time"
              value={form.endsAtTime}
              onChange={(event) =>
                onChange("endsAtTime", event.target.value)
              }
            />
          </Field>
        </div>

        <Field label="یادداشت مربی">
          <Textarea
            disabled={isCreateDisabled}
            maxLength={1000}
            value={form.coachNote}
            onChange={(event) => onChange("coachNote", event.target.value)}
          />
          <span className="text-ql-meta text-muted">
            {form.coachNote.length}/1000
          </span>
        </Field>

        <Button disabled={isSubmitting || isCreateDisabled} type="submit">
          {isSubmitting ? "در حال ساخت..." : "ساخت جلسه کوئست"}
        </Button>
      </form>

      <div className="mt-5 grid gap-3">
        {sessions.length ? (
          sessions.map((session) => (
            <QuestSessionItem
              attendance={attendanceBySessionId[session.id] ?? null}
              attendanceError={attendanceErrorBySessionId[session.id] ?? ""}
              isAttendanceLoading={
                attendanceLoadingBySessionId[session.id] ?? false
              }
              isSubmitting={isSubmitting}
              key={session.id}
              participants={participants}
              session={session}
            />
          ))
        ) : (
          <p className="rounded-control border border-border bg-surface-soft px-3 py-3 text-center text-ql-body text-secondary">
            جلسه‌ای برای این کوئست ثبت نشده است.
          </p>
        )}
      </div>
    </Card>
  );
}

function QuestSessionItem({
  attendance,
  attendanceError,
  isAttendanceLoading,
  isSubmitting,
  participants,
  session
}: {
  attendance: CoachAttendanceSession | null;
  attendanceError: string;
  isAttendanceLoading: boolean;
  isSubmitting: boolean;
  participants: QuestParticipant[];
  session: CoachQuestSession;
}) {
  const currentAttendanceStatus = attendance?.attendance?.status ?? null;
  const participant = findParticipantForSession(participants, session);

  return (
    <div className="rounded-control border border-border/70 bg-surface-soft p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-ql-body font-semibold text-foreground">
            {participant
              ? readParticipantDisplayName(participant)
              : readSessionAthleteName(session)}
          </p>
          <p className="mt-1 text-ql-meta text-secondary">
            {formatDate(session.startsAt)}
          </p>
          <p className="mt-1 text-ql-meta text-secondary" dir="ltr">
            {formatTime(session.startsAt)} - {formatTime(session.endsAt)}
          </p>
          <p className="mt-1 text-ql-meta text-secondary" dir="ltr">
            {session.relationship.phone}
          </p>
        </div>
        <Badge tone={sessionStatusTones[session.status]}>
          {sessionStatusLabels[session.status]}
        </Badge>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3 rounded-control border border-border/70 bg-white px-3 py-2">
        <span className="text-ql-meta text-muted">وضعیت حضور</span>
        <Badge
          tone={
            currentAttendanceStatus
              ? attendanceTones[currentAttendanceStatus]
              : attendanceError
                ? "danger"
                : "neutral"
          }
        >
          {isAttendanceLoading
            ? "در حال دریافت"
            : currentAttendanceStatus
              ? readAttendanceLabel(currentAttendanceStatus)
              : attendanceError
                ? "دریافت نشد"
                : "ثبت نشده"}
        </Badge>
      </div>

      <div className="mt-3">
        <Link
          aria-disabled={isSubmitting}
          className={[
            "inline-flex min-h-10 w-full items-center justify-center rounded-control bg-action px-3 text-ql-meta font-semibold text-white shadow-soft transition-colors",
            isSubmitting ? "pointer-events-none opacity-60" : "hover:bg-action/90"
          ].join(" ")}
          href={`/coach/quests/${session.quest.id}/sessions/${session.id}`}
        >
          جزئیات این جلسه
        </Link>
      </div>
    </div>
  );
}

function Field({
  children,
  helper,
  label
}: {
  children: ReactNode;
  helper?: string;
  label: string;
}) {
  return (
    <label className="grid gap-2">
      <span className="text-ql-body font-medium text-foreground">{label}</span>
      {children}
      {helper ? <span className="text-ql-meta text-muted">{helper}</span> : null}
    </label>
  );
}

function FutureCards() {
  return (
    <section className="grid gap-3">
      {[
        {
          title: "حضور گروهی",
          description: "حضور گروهی در مرحله بعد فعال می‌شود."
        }
      ].map((card) => (
        <Card className="border-border/70 bg-surface-soft opacity-75" key={card.title}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-ql-card-title text-foreground">{card.title}</p>
              <p className="mt-2 text-ql-body text-secondary">
                {card.description}
              </p>
            </div>
            <Badge tone="neutral">غیرفعال</Badge>
          </div>
        </Card>
      ))}
    </section>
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
          : "برای مدیریت کوئست، حساب مربی باید تایید شده باشد."
      }
      title="کوئست‌ساز پس از تایید مربی فعال می‌شود."
    />
  );
}

function DarkInfoLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-2 last:border-b-0 last:pb-0">
      <span className="text-ql-meta text-white/60">{label}</span>
      <span className="text-left text-ql-body font-medium text-white">
        {value}
      </span>
    </div>
  );
}

function isEligibleQuestSessionParticipant(
  participant: QuestParticipant,
  quest: CoachQuest
) {
  const relationship = participant.relationship;

  return (
    participant.status === "ACTIVE" &&
    (participant.paymentStatus === "PAID" ||
      participant.paymentStatus === "WAIVED") &&
    Boolean(relationship) &&
    relationship?.status === "ACTIVE" &&
    relationship.accessStatus === "ACTIVE" &&
    relationship.renewalStatus !== "RENEWAL_REQUIRED" &&
    relationship.renewalStatus !== "ENDED" &&
    relationship.sportDisciplineId === quest.sportDiscipline.id
  );
}

function isQuestTerminal(quest: CoachQuest) {
  return (
    quest.status === "CLOSED" ||
    quest.status === "CANCELLED" ||
    quest.status === "COMPLETED"
  );
}

function sortQuestSessions(sessions: CoachQuestSession[]) {
  return [...sessions].sort(
    (first, second) =>
      new Date(second.startsAt).getTime() - new Date(first.startsAt).getTime()
  );
}

function buildSessionRecord<T>(
  sessionIds: string[],
  readValue: (sessionId: string) => T
): Record<string, T> {
  return sessionIds.reduce<Record<string, T>>((record, sessionId) => {
    record[sessionId] = readValue(sessionId);
    return record;
  }, {});
}

function readParticipantDisplayName(participant: QuestParticipant) {
  return (
    participant.localDisplayName ||
    participant.relationship?.localDisplayName ||
    participant.athleteUser?.displayName ||
    participant.athleteProfile?.publicName ||
    "شرکت‌کننده"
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

function readAttendanceLabel(status: AttendanceStatus) {
  return (
    attendanceOptions.find((option) => option.value === status)?.label ??
    "ثبت شده"
  );
}

function findParticipantForSession(
  participants: QuestParticipant[],
  session: CoachQuestSession
) {
  return participants.find(
    (participant) => participant.relationship?.id === session.relationship.id
  );
}

function readLifecycleActions(
  status: CoachQuestStatus
): Array<"publish" | "close" | "cancel"> {
  if (status === "DRAFT") {
    return ["publish", "cancel"];
  }

  if (status === "PUBLISHED" || status === "ACTIVE") {
    return ["close", "cancel"];
  }

  return [];
}

function readLifecycleLabel(action: "publish" | "close" | "cancel" | null) {
  if (action === "publish") {
    return "انتشار";
  }

  if (action === "close") {
    return "بستن";
  }

  if (action === "cancel") {
    return "لغو کوئست";
  }

  return "ثبت";
}

function readLifecycleTitle(action: "publish" | "close" | "cancel" | null) {
  return action ? `${readLifecycleLabel(action)} کوئست` : "";
}

function readLifecycleDescription(action: "publish" | "close" | "cancel" | null) {
  if (action === "publish") {
    return "با انتشار، کوئست برای مدیریت شرکت‌کننده‌ها آماده می‌شود.";
  }

  if (action === "close") {
    return "بعد از بستن کوئست، افزودن یا تغییر شرکت‌کننده‌ها متوقف می‌شود.";
  }

  if (action === "cancel") {
    return "لغو کوئست وضعیت آن را نهایی می‌کند و این کار برای جریان فعلی برگشت ندارد.";
  }

  return "";
}

function readLifecycleSuccess(action: "publish" | "close" | "cancel") {
  if (action === "publish") {
    return "کوئست منتشر شد.";
  }

  if (action === "close") {
    return "کوئست بسته شد.";
  }

  return "کوئست لغو شد.";
}

function readQuestStatusDescription(quest: CoachQuest) {
  if (quest.status === "DRAFT") {
    return "این کوئست هنوز منتشر نشده است.";
  }

  if (quest.status === "PUBLISHED" && quest.activeParticipantCount > 0) {
    return "این کوئست منتشر شده و ورزشکار فعال دارد.";
  }

  if (quest.status === "PUBLISHED") {
    return "این کوئست منتشر شده و هنوز ورزشکار فعال ندارد.";
  }

  if (quest.status === "ACTIVE") {
    return "این کوئست فعال است. فقط اقدام‌های امن فعلی نمایش داده می‌شود.";
  }

  return "این وضعیت نهایی است و اقدام جدیدی ندارد.";
}

function formatTodayPersianDate() {
  const parts = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  }).formatToParts(new Date());
  const year = parts.find((part) => part.type === "year")?.value ?? "";
  const month = parts.find((part) => part.type === "month")?.value ?? "";
  const day = parts.find((part) => part.type === "day")?.value ?? "";

  return `${year}/${month}/${day}`;
}

function readJalaliCalendarParts(value: string) {
  const parsed = parseJalaliDateInput(value);

  if (parsed) {
    return parsed;
  }

  return readTodayJalaliParts();
}

function parseJalaliDateInput(value: string) {
  const normalized = normalizeNumericText(value)
    .replace(/[.\-\s]+/g, "/")
    .replace(/\/+/g, "/")
    .trim();
  const parts = normalized
    .split("/")
    .map((part) => Number(part))
    .filter((part) => Number.isFinite(part));

  if (parts.length < 3) {
    return null;
  }

  const [first, second, third] = parts;
  const year = first >= 1200 ? first : third;
  const month = first >= 1200 ? second : second;
  const day = first >= 1200 ? third : first;

  if (
    year < 1200 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > getJalaliMonthLength(year, month)
  ) {
    return null;
  }

  return { day, month, year };
}

function readTodayJalaliParts() {
  const parts = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    day: "numeric",
    month: "numeric",
    year: "numeric"
  }).formatToParts(new Date());
  const year = Number(normalizeNumericText(readDatePart(parts, "year")));
  const month = Number(normalizeNumericText(readDatePart(parts, "month")));
  const day = Number(normalizeNumericText(readDatePart(parts, "day")));

  return { day, month, year };
}

function readDatePart(
  parts: Intl.DateTimeFormatPart[],
  type: string
) {
  return parts.find((part) => part.type === type)?.value ?? "";
}

function normalizeNumericText(value: string) {
  return value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}

function formatJalaliDateInput(year: number, month: number, day: number) {
  return `${year}/${String(month).padStart(2, "0")}/${String(day).padStart(2, "0")}`;
}

function readVisibilityLabel(visibility: CoachQuestVisibility) {
  return visibility === "PUBLIC" ? "کوئست عمومی" : "کوئست خصوصی";
}

function readCapacity(quest: CoachQuest) {
  return quest.capacity === null ? "نامحدود" : toPersianNumber(quest.capacity);
}

function formatPrice(quest: CoachQuest) {
  if (!quest.priceAmount || quest.priceAmount === "0") {
    return "رایگان";
  }

  return `${toPersianNumber(Number(quest.priceAmount))} ${quest.currencyCode}`;
}

function formatDateRange(quest: CoachQuest) {
  if (!quest.startsAt && !quest.endsAt) {
    return "ثبت نشده";
  }

  if (quest.startsAt && quest.endsAt) {
    return `${formatDate(quest.startsAt)} تا ${formatDate(quest.endsAt)}`;
  }

  return formatDate(quest.startsAt ?? quest.endsAt ?? "");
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

function validateQuestSessionForm(form: QuestSessionForm): string {
  if (!form.questParticipantId) {
    return "انتخاب شرکت‌کننده لازم است.";
  }

  if (!form.sessionDate.trim()) {
    return "تاریخ جلسه لازم است.";
  }

  if (!form.startsAtTime) {
    return "زمان شروع لازم است.";
  }

  if (!form.endsAtTime) {
    return "زمان پایان لازم است.";
  }

  const dateTimes = buildQuestSessionDateTimes(form);

  if (!dateTimes.ok) {
    return dateTimes.error;
  }

  if (form.coachNote.length > 1000) {
    return "یادداشت مربی حداکثر ۱۰۰۰ کاراکتر است.";
  }

  return "";
}

function buildQuestSessionDateTimes(form: QuestSessionForm):
  | {
      ok: true;
      startsAt: Date;
      endsAt: Date;
    }
  | {
      ok: false;
      error: string;
    } {
  const startsAt = parsePersianDateTime(form.sessionDate, form.startsAtTime);
  const endsAt = parsePersianDateTime(form.sessionDate, form.endsAtTime);

  if (!startsAt.ok || !endsAt.ok) {
    const hasInvalidDate =
      (!startsAt.ok && startsAt.error === "INVALID_DATE") ||
      (!endsAt.ok && endsAt.error === "INVALID_DATE");

    return {
      ok: false,
      error: hasInvalidDate
        ? "تاریخ جلسه معتبر نیست. مثال درست: ۱۴۰۳/۱۲/۱۰"
        : "زمان جلسه معتبر نیست."
    };
  }

  if (startsAt.date.getTime() >= endsAt.date.getTime()) {
    return {
      ok: false,
      error: "زمان شروع باید قبل از زمان پایان باشد."
    };
  }

  return {
    ok: true,
    startsAt: startsAt.date,
    endsAt: endsAt.date
  };
}

function readFriendlyError(message: string) {
  if (message.includes("Unauthorized")) {
    return "برای مشاهده کوئست دوباره وارد حساب شو.";
  }

  if (message.includes("not found")) {
    return "کوئست پیدا نشد یا به این حساب تعلق ندارد.";
  }

  return "جزئیات کوئست دریافت نشد. دوباره تلاش کن.";
}

function readActionError(message: string) {
  if (message.includes("summary") || message.includes("description")) {
    return "برای انتشار، خلاصه یا جزئیات کوئست لازم است.";
  }

  if (message.includes("capacity")) {
    return "ظرفیت کوئست برای این تغییر وضعیت معتبر نیست.";
  }

  if (message.includes("draft") || message.includes("status")) {
    return "تغییر وضعیت این کوئست مجاز نیست.";
  }

  return "تغییر وضعیت کوئست انجام نشد.";
}

function readQuestSessionError(message: string) {
  const lowerMessage = message.toLowerCase();

  if (
    lowerMessage.includes("transition") ||
    lowerMessage.includes("allowed") ||
    lowerMessage.includes("status")
  ) {
    return "تغییر وضعیت این جلسه مجاز نیست.";
  }

  if (
    lowerMessage.includes("relationship") ||
    lowerMessage.includes("connection") ||
    lowerMessage.includes("access") ||
    lowerMessage.includes("renewal")
  ) {
    return "برای این جلسه، وضعیت رابطه یا دسترسی معتبر نیست.";
  }

  if (
    lowerMessage.includes("participant") ||
    lowerMessage.includes("paid") ||
    lowerMessage.includes("waived")
  ) {
    return "برای ساخت جلسه، حداقل یک شرکت‌کننده فعال لازم است.";
  }

  if (
    lowerMessage.includes("overlap") ||
    lowerMessage.includes("time range") ||
    lowerMessage.includes("another session")
  ) {
    return "برای این بازه زمانی، جلسه هم‌زمان دیگری ثبت شده است.";
  }

  if (
    lowerMessage.includes("unauthorized") ||
    lowerMessage.includes("token") ||
    lowerMessage.includes("auth")
  ) {
    return "برای تغییر وضعیت دوباره وارد حساب شو.";
  }

  return "عملیات جلسه کوئست انجام نشد. دوباره تلاش کن.";
}

function readAttendanceError(message: string) {
  const lowerMessage = message.toLowerCase();

  if (
    lowerMessage.includes("athlete profile") ||
    lowerMessage.includes("profile is required")
  ) {
    return "برای ثبت حضور، این جلسه باید به پروفایل ورزشکار متصل باشد.";
  }

  if (
    lowerMessage.includes("forbidden") ||
    lowerMessage.includes("required") ||
    lowerMessage.includes("verification")
  ) {
    return "دسترسی ثبت حضور برای این حساب فعال نیست.";
  }

  if (
    lowerMessage.includes("unauthorized") ||
    lowerMessage.includes("token") ||
    lowerMessage.includes("auth")
  ) {
    return "برای ثبت حضور دوباره وارد حساب شو.";
  }

  if (lowerMessage.includes("not found")) {
    return "جلسه پیدا نشد یا به این حساب تعلق ندارد.";
  }

  return "ثبت حضور انجام نشد. دوباره تلاش کن.";
}

function readParticipantError(message: string) {
  if (message.includes("already exists")) {
    return "برای این شماره، شرکت‌کننده باز در همین کوئست وجود دارد.";
  }

  if (message.includes("capacity")) {
    return "ظرفیت کوئست تکمیل شده است.";
  }

  if (message.includes("status")) {
    return "تغییر وضعیت شرکت‌کننده در این مرحله مجاز نیست.";
  }

  return "عملیات شرکت‌کننده انجام نشد. دوباره تلاش کن.";
}
