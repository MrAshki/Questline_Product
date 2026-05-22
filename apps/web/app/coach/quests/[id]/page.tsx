"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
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
  Modal,
  PageHeader,
  Textarea,
  Toast
} from "../../../../components/ui";
import {
  activateQuestParticipant,
  addQuestParticipant,
  cancelCoachQuest,
  cancelQuestParticipant,
  closeCoachQuest,
  createCoachQuestSession,
  getCoachQuest,
  getCoachVerificationStatus,
  getSessionAttendance,
  listCoachQuestSessions,
  listQuestParticipants,
  markSessionAttendance,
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
  type UpdateCoachSessionStatusPayload,
  updateCoachQuestSessionStatus
} from "../../../../lib/auth-client";
import { parsePersianDateTime } from "../../../../lib/persian-date";

type ParticipantForm = {
  phone: string;
  localDisplayName: string;
};

type QuestSessionForm = {
  questParticipantId: string;
  sessionDate: string;
  startsAtTime: string;
  endsAtTime: string;
  coachNote: string;
};

type QuestAttendanceState = Record<string, CoachAttendanceSession | null>;

type QuestAttendanceTextState = Record<string, string>;

type QuestAttendanceLoadingState = Record<string, boolean>;

type AttendanceSelection = Extract<
  AttendanceStatus,
  "PRESENT" | "ABSENT" | "EXCUSED"
>;

const initialQuestSessionForm: QuestSessionForm = {
  questParticipantId: "",
  sessionDate: "",
  startsAtTime: "",
  endsAtTime: "",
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

const sessionAttendanceOptions: Array<{
  value: AttendanceSelection;
  label: string;
}> = [
  { value: "PRESENT", label: "حاضر" },
  { value: "ABSENT", label: "غایب" },
  { value: "EXCUSED", label: "هماهنگ‌شده" }
];

const questSessionSuccessMessages: Record<
  UpdateCoachSessionStatusPayload["status"],
  string
> = {
  IN_PROGRESS: "جلسه شروع شد.",
  COMPLETED: "جلسه تکمیل شد.",
  CANCELLED: "جلسه لغو شد.",
  NO_SHOW: "عدم حضور ثبت شد."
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
  const router = useRouter();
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
  const [pendingAction, setPendingAction] = useState<
    "publish" | "close" | "cancel" | null
  >(null);
  const [selectedSession, setSelectedSession] =
    useState<CoachQuestSession | null>(null);
  const [isAttendanceModalOpen, setIsAttendanceModalOpen] = useState(false);
  const [attendanceSelection, setAttendanceSelection] =
    useState<AttendanceSelection | "">("");
  const [attendanceSubmitError, setAttendanceSubmitError] = useState("");
  const [isAttendanceSubmitting, setIsAttendanceSubmitting] = useState(false);
  const [isAttendanceConfirmOpen, setIsAttendanceConfirmOpen] = useState(false);
  const [isCancelSessionConfirmOpen, setIsCancelSessionConfirmOpen] =
    useState(false);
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

  async function submitLifecycleAction() {
    if (!quest || !pendingAction) {
      return;
    }

    setIsSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const updatedQuest =
        pendingAction === "publish"
          ? await publishCoachQuest(accessToken, quest.id)
          : pendingAction === "close"
            ? await closeCoachQuest(accessToken, quest.id)
            : await cancelCoachQuest(accessToken, quest.id);

      setQuest(updatedQuest);
      setPendingAction(null);
      setSuccess(readLifecycleSuccess(pendingAction));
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
      setSuccess("شرکت‌کننده به کوئست اضافه شد.");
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

  async function handleParticipantAction(
    participant: QuestParticipant,
    action: "activate" | "cancel"
  ) {
    if (!quest) {
      return;
    }

    setIsParticipantSubmitting(true);
    setParticipantError("");
    setSuccess("");

    try {
      if (action === "activate") {
        await activateQuestParticipant(accessToken, quest.id, participant.id);
        setSuccess("شرکت‌کننده فعال شد.");
      } else {
        await cancelQuestParticipant(accessToken, quest.id, participant.id);
        setSuccess("شرکت‌کننده لغو شد.");
      }

      await refreshQuestAndParticipants();
    } catch (participantActionError) {
      setParticipantError(
        participantActionError instanceof Error
          ? readParticipantError(participantActionError.message)
          : "تغییر وضعیت شرکت‌کننده انجام نشد."
      );
    } finally {
      setIsParticipantSubmitting(false);
    }
  }

  function updateSessionForm(field: keyof QuestSessionForm, value: string) {
    setSessionForm((current) => ({ ...current, [field]: value }));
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
      setSuccess("جلسه کوئست ساخته شد.");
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

  async function handleStartQuestSession(session: CoachQuestSession) {
    if (!quest) {
      return;
    }

    if (session.status === "IN_PROGRESS") {
      await openAttendanceModal(session);
      return;
    }

    if (session.status !== "SCHEDULED") {
      setSuccess("این جلسه قبلاً بسته شده است.");
      setSelectedSession(null);
      return;
    }

    setIsSessionSubmitting(true);
    setSessionError("");
    setSuccess("");

    try {
      const updatedSession = await updateCoachQuestSessionStatus(
        accessToken,
        quest.id,
        session.id,
        { status: "IN_PROGRESS" }
      );
      await refreshQuestAndParticipants();
      setSelectedSession(updatedSession);
      await openAttendanceModal(updatedSession);
      setSuccess(questSessionSuccessMessages.IN_PROGRESS);
    } catch (statusError) {
      await refreshQuestAndParticipants().catch(() => undefined);
      setSessionError(
        statusError instanceof Error
          ? readQuestSessionError(statusError.message)
          : "تغییر وضعیت انجام نشد. دوباره تلاش کن."
      );
    } finally {
      setIsSessionSubmitting(false);
    }
  }

  function openSessionDetails(session: CoachQuestSession) {
    setSelectedSession(session);
    setIsAttendanceModalOpen(false);
    setIsCancelSessionConfirmOpen(false);
    setIsAttendanceConfirmOpen(false);
    setAttendanceSubmitError("");
    setAttendanceSelection(
      readSelectableAttendanceStatus(
        attendanceBySessionId[session.id]?.attendance?.status
      )
    );
  }

  async function openAttendanceModal(session: CoachQuestSession) {
    setSelectedSession(session);
    setIsCancelSessionConfirmOpen(false);
    setIsAttendanceConfirmOpen(false);
    setAttendanceSubmitError("");

    const attendance = await ensureSessionAttendance(session);

    setAttendanceSelection(
      readSelectableAttendanceStatus(attendance?.attendance?.status)
    );
    setIsAttendanceModalOpen(true);
  }

  async function ensureSessionAttendance(session: CoachQuestSession) {
    if (attendanceBySessionId[session.id] !== undefined) {
      return attendanceBySessionId[session.id];
    }

    setAttendanceLoadingBySessionId((current) => ({
      ...current,
      [session.id]: true
    }));

    try {
      const attendance = await getSessionAttendance(accessToken, session.id);
      setAttendanceBySessionId((current) => ({
        ...current,
        [session.id]: attendance
      }));
      setAttendanceErrorBySessionId((current) => ({
        ...current,
        [session.id]: ""
      }));
      return attendance;
    } catch (attendanceError) {
      setAttendanceErrorBySessionId((current) => ({
        ...current,
        [session.id]: readAttendanceError(
          attendanceError instanceof Error ? attendanceError.message : ""
        )
      }));
      return null;
    } finally {
      setAttendanceLoadingBySessionId((current) => ({
        ...current,
        [session.id]: false
      }));
    }
  }

  async function submitSessionAttendance() {
    if (!selectedSession) {
      return;
    }

    if (!attendanceSelection) {
      setAttendanceSubmitError("وضعیت حضور را انتخاب کن.");
      return;
    }

    setIsAttendanceSubmitting(true);
    setAttendanceSubmitError("");
    setSuccess("");

    try {
      const updatedAttendance = await markSessionAttendance(
        accessToken,
        selectedSession.id,
        { status: attendanceSelection }
      );
      setAttendanceBySessionId((current) => ({
        ...current,
        [selectedSession.id]: updatedAttendance
      }));
      setIsAttendanceConfirmOpen(true);
      setSuccess("حضور و غیاب ثبت شد.");
    } catch (attendanceError) {
      setAttendanceSubmitError(
        readAttendanceError(
          attendanceError instanceof Error ? attendanceError.message : ""
        )
      );
    } finally {
      setIsAttendanceSubmitting(false);
    }
  }

  const isApproved = verification?.verification.status === "APPROVED";
  const eligibleParticipants = quest
    ? participants.filter((participant) =>
        isEligibleQuestSessionParticipant(participant, quest)
      )
    : [];
  const isSessionModalOpen =
    Boolean(selectedSession) ||
    isAttendanceModalOpen ||
    isAttendanceConfirmOpen ||
    isCancelSessionConfirmOpen;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        kicker="کوئست‌ساز"
        title={quest?.title || "جزئیات کوئست"}
        description="مدیریت وضعیت کوئست و شرکت‌کننده‌ها."
        action={
          <Link className="text-ql-body font-medium text-secondary" href="/coach/quests">
            بازگشت
          </Link>
        }
      />

      {success ? (
        <Toast description={success} title="ثبت شد" tone="success" />
      ) : null}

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
          <QuestOverviewCard quest={quest} />
          <LifecycleActionsCard quest={quest} onAction={setPendingAction} />
          <ParticipantsCard
            form={form}
            inviteState={inviteState}
            isSubmitting={isParticipantSubmitting}
            participants={participants}
            participantError={participantError}
            quest={quest}
            onAction={(participant, action) =>
              void handleParticipantAction(participant, action)
            }
            onChange={setForm}
            onSubmit={handleAddParticipant}
          />
          <QuestSessionsCard
            eligibleParticipants={eligibleParticipants}
            form={sessionForm}
            isSubmitting={isSessionSubmitting}
            participants={participants}
            quest={quest}
            sessionError={sessionError}
            sessions={questSessions}
            attendanceBySessionId={attendanceBySessionId}
            attendanceErrorBySessionId={attendanceErrorBySessionId}
            attendanceLoadingBySessionId={attendanceLoadingBySessionId}
            onChange={updateSessionForm}
            onSessionDetails={openSessionDetails}
            onSubmit={handleCreateQuestSession}
          />
          <FutureCards />
        </>
      ) : null}

      <Modal
        description={readLifecycleDescription(pendingAction)}
        footer={
          <div className="grid grid-cols-2 gap-3">
            <Button
              disabled={isSubmitting}
              variant="secondary"
              onClick={() => setPendingAction(null)}
            >
              انصراف
            </Button>
            <Button
              disabled={isSubmitting}
              variant={pendingAction === "cancel" ? "danger" : "primary"}
              onClick={() => void submitLifecycleAction()}
            >
              {isSubmitting ? "در حال ثبت..." : readLifecycleLabel(pendingAction)}
            </Button>
          </div>
        }
        open={Boolean(pendingAction)}
        title={readLifecycleTitle(pendingAction)}
      />

      {isSessionModalOpen ? (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-md"
        />
      ) : null}

      <Modal
        footer={
          <div className="grid gap-3">
            <Button
              disabled={isSessionSubmitting}
              onClick={() =>
                selectedSession ? void handleStartQuestSession(selectedSession) : undefined
              }
            >
              {isSessionSubmitting ? "در حال شروع..." : "شروع جلسه"}
            </Button>
            <Button
              disabled={isSessionSubmitting}
              variant="danger"
              onClick={() => setIsCancelSessionConfirmOpen(true)}
            >
              لغو کلاس
            </Button>
            <Button
              disabled={isSessionSubmitting}
              variant="secondary"
              onClick={() => setSelectedSession(null)}
            >
              برگشت
            </Button>
          </div>
        }
        open={
          Boolean(selectedSession) &&
          !isCancelSessionConfirmOpen &&
          !isAttendanceModalOpen &&
          !isAttendanceConfirmOpen
        }
        title="جزئیات این جلسه"
      >
        {selectedSession ? (
          <div className="grid gap-3 text-right">
            <div className="rounded-control border border-border bg-surface-soft px-3 py-3">
              <p className="text-ql-body font-semibold text-foreground">
                {readSessionAthleteName(selectedSession)}
              </p>
              <p className="mt-1 text-ql-meta text-secondary">
                {formatDate(selectedSession.startsAt)}
              </p>
              <p className="mt-1 text-ql-meta text-secondary" dir="ltr">
                {formatTime(selectedSession.startsAt)} -{" "}
                {formatTime(selectedSession.endsAt)}
              </p>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        footer={
          <div className="grid gap-3">
            <Button
              className="bg-success text-white hover:bg-success/90"
              disabled={
                isAttendanceSubmitting ||
                !readSessionAthleteProfileId(selectedSession)
              }
              onClick={() => void submitSessionAttendance()}
            >
              {isAttendanceSubmitting ? "در حال ثبت..." : "ثبت حضور و غیاب"}
            </Button>
            <Button
              disabled={isAttendanceSubmitting}
              variant="secondary"
              onClick={() => setIsAttendanceModalOpen(false)}
            >
              برگشت
            </Button>
          </div>
        }
        open={
          Boolean(selectedSession) &&
          isAttendanceModalOpen &&
          !isAttendanceConfirmOpen
        }
        title="جزئیات این جلسه"
      >
        {selectedSession ? (
          <AttendanceModalContent
            attendance={attendanceBySessionId[selectedSession.id] ?? null}
            error={
              attendanceSubmitError ||
              attendanceErrorBySessionId[selectedSession.id] ||
              ""
            }
            isLoading={attendanceLoadingBySessionId[selectedSession.id] ?? false}
            participant={findParticipantForSession(participants, selectedSession)}
            selectedStatus={attendanceSelection}
            session={selectedSession}
            onSelectStatus={(status) => {
              setAttendanceSelection(status);
              setAttendanceSubmitError("");
            }}
          />
        ) : null}
      </Modal>

      <Modal
        description="از صحت حضور و غیاب اطمینان دارید؟"
        footer={
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="secondary"
              onClick={() => setIsAttendanceConfirmOpen(false)}
            >
              برگشت
            </Button>
            <Button
              onClick={() => {
                setIsAttendanceConfirmOpen(false);
                setIsAttendanceModalOpen(false);
                setSelectedSession(null);
              }}
            >
              بله، پایان جلسه
            </Button>
          </div>
        }
        open={isAttendanceConfirmOpen}
        title="از صحت حضور و غیاب اطمینان دارید؟"
      />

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
            <Button
              variant="secondary"
              onClick={() => setIsCancelSessionConfirmOpen(false)}
            >
              برگشت
            </Button>
            <Button
              onClick={() => router.push("/coach/support/session-cancellation")}
            >
              ادامه
            </Button>
          </div>
        }
        open={isCancelSessionConfirmOpen}
        title="لغو کلاس"
      />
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
  onSessionDetails,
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
  onSessionDetails: (session: CoachQuestSession) => void;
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
              onSessionDetails={onSessionDetails}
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
  onSessionDetails,
  participants,
  session
}: {
  attendance: CoachAttendanceSession | null;
  attendanceError: string;
  isAttendanceLoading: boolean;
  isSubmitting: boolean;
  onSessionDetails: (session: CoachQuestSession) => void;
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
        <Button
          className="w-full"
          disabled={isSubmitting}
          size="sm"
          onClick={() => onSessionDetails(session)}
        >
          جزئیات این جلسه
        </Button>
      </div>
    </div>
  );
}

function AttendanceModalContent({
  attendance,
  error,
  isLoading,
  onSelectStatus,
  participant,
  selectedStatus,
  session
}: {
  attendance: CoachAttendanceSession | null;
  error: string;
  isLoading: boolean;
  onSelectStatus: (status: AttendanceSelection) => void;
  participant: QuestParticipant | undefined;
  selectedStatus: AttendanceSelection | "";
  session: CoachQuestSession;
}) {
  const isAttendanceLocked = !readSessionAthleteProfileId(session);
  const participantName = participant
    ? readParticipantDisplayName(participant)
    : readSessionAthleteName(session);
  const currentStatus = attendance?.attendance?.status ?? null;

  return (
    <div className="grid gap-3 text-right">
      <div className="grid grid-cols-3 gap-2 rounded-control border border-border bg-surface-soft px-3 py-3">
        <div>
          <p className="text-ql-meta text-muted">تاریخ</p>
          <p className="mt-1 text-ql-meta font-semibold text-foreground">
            {formatDate(session.startsAt)}
          </p>
        </div>
        <div>
          <p className="text-ql-meta text-muted">زمان</p>
          <p className="mt-1 text-ql-meta font-semibold text-foreground" dir="ltr">
            {formatTime(session.startsAt)} - {formatTime(session.endsAt)}
          </p>
        </div>
        <div>
          <p className="text-ql-meta text-muted">شرکت‌کننده</p>
          <p className="mt-1 text-ql-meta font-semibold text-foreground">
            {toPersianNumber(1)}
          </p>
        </div>
      </div>

      {isAttendanceLocked ? (
        <p className="rounded-control border border-border bg-surface-soft px-3 py-2 text-ql-meta text-secondary">
          برای ثبت حضور، این جلسه باید به پروفایل ورزشکار متصل باشد.
        </p>
      ) : null}

      {error ? (
        <p className="rounded-control border border-danger/20 bg-danger/5 px-3 py-2 text-ql-meta text-danger">
          {error}
        </p>
      ) : null}

      <div className="rounded-control border border-border/70 bg-white px-3 py-3">
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-action/10 text-ql-body font-bold text-action">
            {participantName.slice(0, 1)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-ql-body font-semibold text-foreground">
              {participantName}
            </p>
            <p className="mt-1 text-ql-meta text-muted">
              {isLoading
                ? "در حال دریافت حضور و غیاب"
                : currentStatus
                  ? readAttendanceLabel(currentStatus)
                  : "حضور و غیاب ثبت نشده"}
            </p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          {sessionAttendanceOptions.map((option) => {
            const isSelected = selectedStatus === option.value;

            return (
              <button
                className={[
                  "min-h-10 rounded-control border px-2 text-ql-meta font-semibold shadow-soft transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                  isSelected
                    ? "border-action bg-action text-white"
                    : "border-border bg-surface text-secondary"
                ].join(" ")}
                disabled={isAttendanceLocked || isLoading}
                key={option.value}
                onClick={() => onSelectStatus(option.value)}
                type="button"
              >
                {option.label}
              </button>
            );
          })}
        </div>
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
      new Date(first.startsAt).getTime() - new Date(second.startsAt).getTime()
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

function readSessionAthleteProfileId(session: CoachQuestSession | null) {
  return session?.athlete.profileId ?? session?.athleteProfileId ?? null;
}

function readAttendanceLabel(status: AttendanceStatus) {
  return (
    attendanceOptions.find((option) => option.value === status)?.label ??
    "ثبت شده"
  );
}

function readSelectableAttendanceStatus(
  status: AttendanceStatus | null | undefined
): AttendanceSelection | "" {
  return sessionAttendanceOptions.some((option) => option.value === status)
    ? (status as AttendanceSelection)
    : "";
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
