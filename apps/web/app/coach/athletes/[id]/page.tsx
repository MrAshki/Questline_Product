"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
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
  Toast
} from "../../../../components/ui";
import {
  deleteCoachAthlete,
  getCoachAthlete,
  getCoachVerificationStatus,
  listCoachRenewalAlerts,
  listCoachSessions,
  updateCoachAthlete,
  type CoachAthleteConnection,
  type CoachAthleteConnectionStatus,
  type CoachRenewalAlert,
  type CoachTrainingSession,
  type CoachVerificationStatusResponse,
  type SessionStatus
} from "../../../../lib/auth-client";

type ManualStatus = Extract<
  CoachAthleteConnectionStatus,
  "ACTIVE" | "PAUSED" | "ENDED" | "CANCELLED"
>;

const statusLabels: Record<CoachAthleteConnectionStatus, string> = {
  DRAFT: "پیش‌نویس",
  INVITED: "دعوت شده",
  PENDING_ACCEPTANCE: "در انتظار پذیرش",
  PENDING_SETUP: "در انتظار تکمیل اطلاعات",
  ACTIVE: "فعال",
  PAUSED: "متوقف",
  ENDED: "پایان یافته",
  REJECTED: "رد شده",
  CANCELLED: "لغو شده"
};

const statusTones: Record<
  CoachAthleteConnectionStatus,
  "neutral" | "success" | "warning" | "danger"
> = {
  DRAFT: "neutral",
  INVITED: "warning",
  PENDING_ACCEPTANCE: "warning",
  PENDING_SETUP: "warning",
  ACTIVE: "success",
  PAUSED: "neutral",
  ENDED: "neutral",
  REJECTED: "danger",
  CANCELLED: "danger"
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

const activeStatusActions: Array<{ status: ManualStatus; label: string }> = [
  { status: "PAUSED", label: "توقف موقت" },
  { status: "ENDED", label: "پایان ارتباط" },
  { status: "CANCELLED", label: "لغو ارتباط" }
];

const pendingStatusActions: Array<{ status: ManualStatus; label: string }> = [
  { status: "CANCELLED", label: "لغو دعوت" }
];

const futureCards = [
  {
    title: "پرداخت‌ها",
    description: "گزارش تراکنش‌ها در مرحله بعد فعال می‌شود."
  },
  {
    title: "برنامه تمرینی",
    description: "ساخت برنامه تمرینی هنوز در MVP فعال نیست."
  },
  {
    title: "پیام‌ها",
    description: "پیام‌رسانی در مرحله جداگانه اضافه می‌شود."
  }
];

export default function CoachAthleteDetailPage() {
  return (
    <CoachAppShell maxWidth="mobile" title="پرونده ورزشکار">
      <RequireRole allowedRoles={["COACH"]}>
        {({ accessToken }) => (
          <CoachAthleteDetailContent accessToken={accessToken} />
        )}
      </RequireRole>
    </CoachAppShell>
  );
}

function CoachAthleteDetailContent({ accessToken }: { accessToken: string }) {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params.id;
  const [verification, setVerification] =
    useState<CoachVerificationStatusResponse | null>(null);
  const [athlete, setAthlete] = useState<CoachAthleteConnection | null>(null);
  const [sessions, setSessions] = useState<CoachTrainingSession[]>([]);
  const [renewalAlert, setRenewalAlert] = useState<CoachRenewalAlert | null>(
    null
  );
  const [localDisplayName, setLocalDisplayName] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isActivateModalOpen, setIsActivateModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  async function loadPage() {
    setIsLoading(true);
    setError("");

    try {
      const verificationResult = await getCoachVerificationStatus(accessToken);
      setVerification(verificationResult);

      if (verificationResult.verification.status !== "APPROVED") {
        setAthlete(null);
        setSessions([]);
        setRenewalAlert(null);
        return;
      }

      const [athleteResult, sessionsResult, renewalAlertsResult] =
        await Promise.all([
          getCoachAthlete(accessToken, id),
          listCoachSessions(accessToken, {
            relationshipId: id,
            limit: 50
          }),
          listCoachRenewalAlerts(accessToken)
        ]);

      setAthlete(athleteResult);
      setLocalDisplayName(athleteResult.localDisplayName);
      setSessions(
        [...sessionsResult.items]
          .sort(
            (first, second) =>
              new Date(second.startsAt).getTime() -
              new Date(first.startsAt).getTime()
          )
          .slice(0, 5)
      );
      setRenewalAlert(
        renewalAlertsResult.items.find((alert) => alert.relationshipId === id) ??
          null
      );
    } catch (pageError) {
      setError(
        pageError instanceof Error
          ? pageError.message
          : "اطلاعات پرونده ورزشکار دریافت نشد."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadPage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, id]);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!athlete || !localDisplayName.trim()) {
      setError("نام نمایشی لازم است.");
      return;
    }

    setIsSaving(true);
    setError("");
    setSuccess("");

    try {
      const result = await updateCoachAthlete(accessToken, athlete.id, {
        localDisplayName: localDisplayName.trim()
      });
      setAthlete(result);
      setLocalDisplayName(result.localDisplayName);
      setSuccess("نام نمایشی به‌روزرسانی شد.");
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "ذخیره انجام نشد."
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleStatus(status: ManualStatus) {
    if (!athlete) {
      return;
    }

    setIsSaving(true);
    setError("");
    setSuccess("");

    try {
      const result = await updateCoachAthlete(accessToken, athlete.id, {
        status
      });
      setAthlete(result);
      setSuccess("وضعیت ارتباط به‌روزرسانی شد.");
    } catch (statusError) {
      setError(
        statusError instanceof Error
          ? statusError.message
          : "تغییر وضعیت انجام نشد."
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleActivate() {
    if (!athlete) {
      return;
    }

    setIsSaving(true);
    setError("");
    setSuccess("");

    try {
      const result = await updateCoachAthlete(accessToken, athlete.id, {
        status: "ACTIVE"
      });
      setAthlete(result);
      setIsActivateModalOpen(false);
      setSuccess("رابطه فعال شد.");
    } catch (activateError) {
      setError(
        activateError instanceof Error
          ? activateError.message
          : "فعال‌سازی رابطه انجام نشد."
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (!athlete || !window.confirm("این ارتباط حذف شود؟")) {
      return;
    }

    setIsDeleting(true);
    setError("");

    try {
      await deleteCoachAthlete(accessToken, athlete.id);
      router.replace("/coach/athletes");
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "حذف ارتباط انجام نشد."
      );
      setIsDeleting(false);
    }
  }

  const isActive = athlete?.status === "ACTIVE";
  const isPendingSetup = athlete?.status === "PENDING_SETUP";
  const nextSession = useMemo(() => readNextSession(sessions), [sessions]);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        kicker="ورزشکاران"
        title={athlete?.localDisplayName || "پرونده ورزشکار"}
        description={
          isActive
            ? "جلسه، حضور و وضعیت این رابطه از همین صفحه مدیریت می‌شود."
            : isPendingSetup
              ? "ورزشکار دعوت را پذیرفته و منتظر فعال‌سازی رابطه است."
              : "این رابطه هنوز برای عملیات مربی فعال نیست."
        }
        action={
          <Link
            className="text-ql-body font-medium text-secondary"
            href="/coach/athletes"
          >
            بازگشت
          </Link>
        }
      />

      {isLoading ? (
        <div className="grid gap-3">
          <LoadingSkeleton />
          <LoadingSkeleton className="h-40 w-full" />
          <LoadingSkeleton className="h-32 w-full" />
        </div>
      ) : null}

      {!isLoading && error && !athlete ? (
        <ErrorState
          action={<Button onClick={() => void loadPage()}>تلاش دوباره</Button>}
          description={error}
          title="خطا"
        />
      ) : null}

      {!isLoading && verification?.verification.status !== "APPROVED" ? (
        <VerificationRequiredState verification={verification} />
      ) : null}

      {!isLoading && athlete ? (
        <>
          {error ? <Toast description={error} title="خطا" tone="danger" /> : null}
          {success ? (
            <Toast description={success} title="ثبت شد" tone="success" />
          ) : null}

          <OverviewCard athlete={athlete} nextSession={nextSession} />

          <PrimaryActionsCard athlete={athlete} isActive={isActive} />

          {isPendingSetup ? <PendingSetupReviewState /> : null}

          {!isActive && !isPendingSetup ? (
            <LockedState
              title="رابطه هنوز فعال نیست."
              description="بعد از پذیرش و فعال‌سازی، ساخت جلسه و پیگیری حضور برای این ورزشکار باز می‌شود."
            />
          ) : null}

          <SessionsCard
            athlete={athlete}
            isActive={isActive}
            sessions={sessions}
          />

          <AttendanceGuideCard sessions={sessions} />

          <RenewalAccessCard athlete={athlete} renewalAlert={renewalAlert} />

          <RelationshipSettingsCard
            athlete={athlete}
            isPendingSetup={isPendingSetup}
            isSaving={isSaving}
            localDisplayName={localDisplayName}
            onActivate={() => setIsActivateModalOpen(true)}
            onLocalDisplayNameChange={setLocalDisplayName}
            onSave={handleSave}
            onStatus={(status) => void handleStatus(status)}
          />

          <FutureCards />

          <Button
            disabled={isDeleting}
            variant="danger"
            onClick={() => void handleDelete()}
          >
            {isDeleting ? "در حال حذف..." : "حذف ارتباط"}
          </Button>

          <Modal
            description="بعد از فعال‌سازی، این رابطه به عنوان رابطه فعال مربی و ورزشکار ثبت می‌شود و امکان ساخت جلسه برای آن باز می‌شود."
            footer={
              <div className="grid grid-cols-2 gap-3">
                <Button
                  disabled={isSaving}
                  variant="secondary"
                  onClick={() => setIsActivateModalOpen(false)}
                >
                  لغو
                </Button>
                <Button disabled={isSaving} onClick={() => void handleActivate()}>
                  فعال‌سازی
                </Button>
              </div>
            }
            open={isActivateModalOpen}
            title="فعال‌سازی رابطه"
          />
        </>
      ) : null}
    </div>
  );
}

function OverviewCard({
  athlete,
  nextSession
}: {
  athlete: CoachAthleteConnection;
  nextSession: CoachTrainingSession | null;
}) {
  return (
    <Card className="border-priority/10 bg-priority text-white shadow-surface">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-ql-meta text-white/68">پرونده رابطه</p>
          <h2 className="mt-2 font-heading text-xl font-bold text-white">
            {athlete.localDisplayName}
          </h2>
          <p className="mt-1 text-ql-body text-white/72">
            {athlete.sportDiscipline.nameFa}
          </p>
        </div>
        <Badge tone={statusTones[athlete.status]}>
          {statusLabels[athlete.status]}
        </Badge>
      </div>

      <div className="mt-5 grid gap-3">
        <DarkInfoLine dir="ltr" label="موبایل" value={athlete.phone} />
        <DarkInfoLine
          label="جلسه بعدی"
          value={
            nextSession
              ? `${formatSessionDate(nextSession.startsAt)}، ${formatTime(
                  nextSession.startsAt
                )}`
              : "جلسه‌ای ثبت نشده"
          }
        />
        <DarkInfoLine
          label="پروفایل متصل"
          value={
            athlete.athleteUser?.displayName ||
            athlete.athleteProfile?.publicName ||
            "ثبت نشده"
          }
        />
      </div>
    </Card>
  );
}

function PrimaryActionsCard({
  athlete,
  isActive
}: {
  athlete: CoachAthleteConnection;
  isActive: boolean;
}) {
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-ql-card-title text-foreground">اقدام اصلی</p>
          <p className="mt-1 text-ql-body text-secondary">
            ساخت جلسه از همین رابطه انجام می‌شود.
          </p>
        </div>
      </div>
      <div className="mt-4 grid gap-2">
        <LinkButton
          disabled={!isActive}
          href={`/coach/sessions/new?relationshipId=${athlete.id}`}
        >
          ساخت جلسه
        </LinkButton>
        <LinkButton
          disabled={!isActive}
          href={`/coach/quests/new?type=private&relationshipId=${athlete.id}`}
        >
          ساخت کوئست اختصاصی
        </LinkButton>
        {!isActive ? (
          <p className="text-ql-meta text-muted">
            ساخت جلسه و کوئست اختصاصی بعد از فعال شدن رابطه در دسترس است.
          </p>
        ) : null}
      </div>
    </Card>
  );
}

function SessionsCard({
  athlete,
  isActive,
  sessions
}: {
  athlete: CoachAthleteConnection;
  isActive: boolean;
  sessions: CoachTrainingSession[];
}) {
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-ql-card-title text-foreground">جلسات اخیر</p>
          <p className="mt-1 text-ql-body text-secondary">
            جلسه‌ها از TrainingSession خوانده می‌شوند.
          </p>
        </div>
        {isActive ? (
          <Link
            className="shrink-0 text-ql-meta font-semibold text-action"
            href={`/coach/sessions/new?relationshipId=${athlete.id}`}
          >
            جدید
          </Link>
        ) : (
          <span className="shrink-0 text-ql-meta font-semibold text-muted">
            غیرفعال
          </span>
        )}
      </div>

      {sessions.length ? (
        <div className="mt-4 grid gap-3">
          {sessions.map((session) => (
            <SessionListItem key={session.id} session={session} />
          ))}
        </div>
      ) : (
        <div className="mt-4 rounded-control border border-border bg-surface-soft p-3 text-center">
          <p className="text-ql-card-title text-foreground">
            جلسه‌ای ثبت نشده.
          </p>
          <p className="mx-auto mt-2 max-w-sm text-ql-body text-secondary">
            بعد از ساخت جلسه، اینجا و در فهرست جلسات مربی و ورزشکار دیده می‌شود.
          </p>
          {isActive ? (
            <div className="mt-3">
              <LinkButton href={`/coach/sessions/new?relationshipId=${athlete.id}`}>
                ساخت اولین جلسه
              </LinkButton>
            </div>
          ) : null}
        </div>
      )}
    </Card>
  );
}

function SessionListItem({ session }: { session: CoachTrainingSession }) {
  return (
    <div className="rounded-control border border-border/70 bg-surface-soft p-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-ql-body font-semibold text-foreground">
            {formatSessionDate(session.startsAt)}
          </p>
          <p className="mt-1 text-ql-meta text-secondary" dir="ltr">
            {formatTime(session.startsAt)} - {formatTime(session.endsAt)}
          </p>
        </div>
        <Badge tone={sessionStatusTones[session.status]}>
          {sessionStatusLabels[session.status]}
        </Badge>
      </div>
      <Link
        className="mt-3 inline-flex min-h-9 w-full items-center justify-center rounded-control border border-border bg-white px-3 text-ql-meta font-semibold text-foreground shadow-soft"
        href={`/coach/sessions/${session.id}`}
      >
        جزئیات و حضور
      </Link>
    </div>
  );
}

function AttendanceGuideCard({
  sessions
}: {
  sessions: CoachTrainingSession[];
}) {
  const nextActionSession = sessions.find(
    (session) =>
      session.status === "SCHEDULED" || session.status === "IN_PROGRESS"
  );

  return (
    <Card>
      <p className="text-ql-card-title text-foreground">حضور و غیاب</p>
      <p className="mt-2 text-ql-body text-secondary">
        ثبت حضور در صفحه جزئیات همان جلسه انجام می‌شود تا منطق attendance تکرار نشود.
      </p>
      {nextActionSession ? (
        <Link
          className="mt-4 inline-flex min-h-control w-full items-center justify-center rounded-control bg-action px-card text-ql-body font-semibold text-white"
          href={`/coach/sessions/${nextActionSession.id}`}
        >
          رفتن به جلسه قابل پیگیری
        </Link>
      ) : (
        <p className="mt-4 rounded-control border border-border bg-surface-soft px-3 py-2 text-ql-body text-secondary">
          جلسه فعالی برای ثبت حضور پیدا نشد.
        </p>
      )}
    </Card>
  );
}

function RenewalAccessCard({
  athlete,
  renewalAlert
}: {
  athlete: CoachAthleteConnection;
  renewalAlert: CoachRenewalAlert | null;
}) {
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-ql-card-title text-foreground">تمدید و دسترسی</p>
          <p className="mt-1 text-ql-body text-secondary">
            وضعیت عملیاتی رابطه برای ساخت جلسه و ادامه دسترسی.
          </p>
        </div>
        <Badge tone={renewalAlert ? alertTone(renewalAlert) : statusTones[athlete.status]}>
          {renewalAlert ? readRenewalStatus(renewalAlert) : statusLabels[athlete.status]}
        </Badge>
      </div>

      {renewalAlert ? (
        <div className="mt-4 grid gap-3 rounded-control border border-warning/25 bg-warning/10 p-3">
          <p className="text-ql-body font-semibold text-foreground">
            {readAlertTitle(renewalAlert)}
          </p>
          <p className="text-ql-body text-secondary">
            {readAlertDescription(renewalAlert)}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <SoftMetric
              label="جلسه باقی‌مانده"
              value={
                renewalAlert.remainingSessions === null
                  ? "نامشخص"
                  : toPersianNumber(renewalAlert.remainingSessions)
              }
            />
            <SoftMetric
              label="پایان دوره"
              value={
                renewalAlert.currentPeriodEndsAt
                  ? formatSessionDate(renewalAlert.currentPeriodEndsAt)
                  : "ثبت نشده"
              }
            />
          </div>
        </div>
      ) : (
        <p className="mt-4 rounded-control border border-border bg-surface-soft px-3 py-2 text-ql-body text-secondary">
          هشدار تمدید یا محدودیت دسترسی برای این رابطه ثبت نشده است.
        </p>
      )}
    </Card>
  );
}

function RelationshipSettingsCard({
  athlete,
  isPendingSetup,
  isSaving,
  localDisplayName,
  onActivate,
  onLocalDisplayNameChange,
  onSave,
  onStatus
}: {
  athlete: CoachAthleteConnection;
  isPendingSetup: boolean;
  isSaving: boolean;
  localDisplayName: string;
  onActivate: () => void;
  onLocalDisplayNameChange: (value: string) => void;
  onSave: (event: FormEvent<HTMLFormElement>) => void;
  onStatus: (status: ManualStatus) => void;
}) {
  const isActive = athlete.status === "ACTIVE";

  return (
    <Card>
      <p className="text-ql-card-title text-foreground">تنظیمات رابطه</p>
      <form className="mt-4 grid gap-3" onSubmit={onSave}>
        <Field label="نام نمایشی نزد مربی">
          <Input
            value={localDisplayName}
            onChange={(event) => onLocalDisplayNameChange(event.target.value)}
          />
        </Field>
        <Button disabled={isSaving} type="submit">
          {isSaving ? "در حال ذخیره..." : "ذخیره نام"}
        </Button>
      </form>

      {isPendingSetup ? (
        <div className="mt-4 grid gap-3 rounded-control border border-border/70 bg-surface-soft p-3">
          <p className="text-ql-body text-secondary">
            بعد از بررسی اطلاعات ورزشکار، رابطه را فعال کن.
          </p>
          <Button disabled={isSaving} onClick={onActivate}>
            فعال‌سازی رابطه
          </Button>
        </div>
      ) : (
        <div className="mt-4 grid gap-3">
          {(isActive ? activeStatusActions : pendingStatusActions).map((action) => (
            <Button
              disabled={isSaving || athlete.status === action.status}
              key={action.status}
              variant={action.status === "PAUSED" ? "secondary" : "danger"}
              onClick={() => onStatus(action.status)}
            >
              {action.label}
            </Button>
          ))}
        </div>
      )}
    </Card>
  );
}

function FutureCards() {
  return (
    <section className="grid gap-3">
      {futureCards.map((card) => (
        <Card
          className="border-border/70 bg-surface-soft opacity-75"
          key={card.title}
        >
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

function PendingSetupReviewState() {
  return (
    <LockedState
      title="در انتظار تکمیل اطلاعات"
      description="ورزشکار دعوت را پذیرفته است، اما رابطه هنوز فعال نشده. بعد از فعال‌سازی، ساخت جلسه باز می‌شود."
    />
  );
}

function VerificationRequiredState({
  verification
}: {
  verification: CoachVerificationStatusResponse | null;
}) {
  return (
    <Card className="border-warning/30 bg-warning/10">
      <Badge tone="warning">تایید مربی لازم است</Badge>
      <p className="mt-3 text-ql-card-title text-foreground">
        برای مدیریت رابطه ورزشکار، حساب مربی باید تایید شده باشد.
      </p>
      {verification?.verification.reviewReason ? (
        <p className="mt-2 text-ql-body text-secondary">
          دلیل بررسی: {verification.verification.reviewReason}
        </p>
      ) : null}
      <div className="mt-4">
        <LinkButton href="/coach/verification">رفتن به تایید مربی</LinkButton>
      </div>
    </Card>
  );
}

function Field({ children, label }: { children: ReactNode; label: string }) {
  return (
    <label className="grid gap-2">
      <span className="text-ql-body font-medium text-foreground">{label}</span>
      {children}
    </label>
  );
}

function DarkInfoLine({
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

function SoftMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-control border border-border/70 bg-white px-3 py-2">
      <p className="text-ql-meta text-muted">{label}</p>
      <p className="mt-1 text-ql-body font-semibold text-foreground">
        {value}
      </p>
    </div>
  );
}

function LinkButton({
  children,
  disabled,
  href
}: {
  children: ReactNode;
  disabled?: boolean;
  href: string;
}) {
  if (disabled) {
    return (
      <span className="inline-flex min-h-control w-full cursor-not-allowed items-center justify-center rounded-control bg-muted/20 px-card text-ql-body font-semibold text-muted">
        {children}
      </span>
    );
  }

  return (
    <Link
      className="inline-flex min-h-control w-full items-center justify-center rounded-control bg-action px-card text-ql-body font-semibold text-white"
      href={href}
    >
      {children}
    </Link>
  );
}

function alertTone(
  alert: CoachRenewalAlert
): "neutral" | "success" | "warning" | "danger" {
  if (alert.severity === "danger") {
    return "danger";
  }

  if (alert.severity === "warning") {
    return "warning";
  }

  return "neutral";
}

function readRenewalStatus(alert: CoachRenewalAlert): string {
  if (alert.accessStatus === "ENDED") {
    return "دسترسی پایان یافته";
  }

  if (alert.accessStatus === "LIMITED") {
    return "دسترسی محدود";
  }

  if (alert.renewalStatus === "RENEWAL_REQUIRED") {
    return "نیاز به تمدید";
  }

  if (alert.renewalStatus === "NEAR_END") {
    return "نزدیک پایان";
  }

  return "فعال";
}

function readAlertTitle(alert: CoachRenewalAlert): string {
  switch (alert.type) {
    case "ACCESS_LIMITED":
      return "دسترسی محدود شده است.";
    case "ACCESS_ENDED":
      return "دسترسی پایان یافته است.";
    case "RENEWAL_REQUIRED":
      return "تمدید لازم است.";
    case "NEAR_END":
      return "رابطه به پایان دوره نزدیک است.";
    case "PERIOD_ENDED":
      return "دوره رابطه تمام شده است.";
    case "LOW_SESSIONS":
      return "جلسه‌های باقی‌مانده کم است.";
    default:
      return "وضعیت نیاز به بررسی دارد.";
  }
}

function readAlertDescription(alert: CoachRenewalAlert): string {
  switch (alert.type) {
    case "ACCESS_LIMITED":
      return "برای ادامه برنامه، وضعیت دسترسی این رابطه را بررسی کن.";
    case "ACCESS_ENDED":
      return "برای ساخت جلسه جدید، دسترسی رابطه باید فعال شود.";
    case "RENEWAL_REQUIRED":
      return "قبل از ادامه جلسات، تمدید رابطه را پیگیری کن.";
    case "NEAR_END":
      return "بهتر است تمدید را قبل از پایان دوره هماهنگ کنی.";
    case "PERIOD_ENDED":
      return "دوره فعلی به پایان رسیده و نیاز به پیگیری دارد.";
    case "LOW_SESSIONS":
      return "تعداد جلسه‌های باقی‌مانده کم است.";
    default:
      return alert.description || "وضعیت این رابطه نیاز به بررسی دارد.";
  }
}

function readNextSession(
  sessions: CoachTrainingSession[]
): CoachTrainingSession | null {
  const now = Date.now();
  const upcomingSessions = sessions
    .filter(
      (session) =>
        new Date(session.startsAt).getTime() >= now &&
        session.status !== "CANCELLED" &&
        session.status !== "NO_SHOW"
    )
    .sort(
      (first, second) =>
        new Date(first.startsAt).getTime() - new Date(second.startsAt).getTime()
    );

  return upcomingSessions[0] ?? null;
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

function toPersianNumber(value: number) {
  return new Intl.NumberFormat("fa-IR", {
    maximumFractionDigits: 0
  }).format(value);
}
