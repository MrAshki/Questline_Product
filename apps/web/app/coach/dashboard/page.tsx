"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { RequireRole } from "../../../components/auth";
import { CoachAppShell } from "../../../components/shells";
import {
  Badge,
  Button,
  Card,
  ErrorState,
  LoadingSkeleton,
  Modal
} from "../../../components/ui";
import {
  getCoachVerificationStatus,
  listCoachRenewalAlerts,
  type CoachRenewalAlert,
  type CoachVerificationStatusResponse,
  type SafeUser
} from "../../../lib/auth-client";

type VerificationStatus =
  CoachVerificationStatusResponse["verification"]["status"];

type VisualIconName =
  | "bell"
  | "calendar"
  | "check"
  | "clock"
  | "file"
  | "message"
  | "plus"
  | "spark"
  | "users";

type Tone = "accent" | "success" | "warning" | "danger" | "neutral";

const verificationStatusLabels: Partial<Record<VerificationStatus, string>> = {
  DRAFT: "تکمیل نشده",
  PENDING_REVIEW: "در انتظار بررسی",
  NEEDS_MORE_INFO: "نیاز به تکمیل",
  REJECTED: "رد شده",
  SUSPENDED: "تعلیق شده"
};

const renewalAlertCopy: Record<
  CoachRenewalAlert["type"],
  { title: string; description: string }
> = {
  ACCESS_LIMITED: {
    title: "دسترسی محدود شده",
    description: "یک رابطه فعال محدودیت دسترسی دارد."
  },
  ACCESS_ENDED: {
    title: "دسترسی پایان یافته",
    description: "دسترسی یک رابطه فعال پایان یافته است."
  },
  RENEWAL_REQUIRED: {
    title: "تمدید لازم است",
    description: "یک رابطه فعال نیاز به تمدید دارد."
  },
  NEAR_END: {
    title: "نزدیک پایان دوره",
    description: "یک بسته یا دوره به پایان نزدیک شده است."
  },
  PERIOD_ENDED: {
    title: "دوره پایان یافته",
    description: "دوره فعلی یک رابطه به پایان رسیده است."
  },
  LOW_SESSIONS: {
    title: "جلسات کم مانده",
    description: "از بسته ورزشکار دو جلسه یا کمتر باقی مانده است."
  }
};

const severityLabels: Record<CoachRenewalAlert["severity"], string> = {
  danger: "فوری",
  warning: "نیازمند توجه",
  info: "اطلاع"
};

const severityTones: Record<CoachRenewalAlert["severity"], Tone> = {
  danger: "danger",
  warning: "warning",
  info: "accent"
};

const severityCardClasses: Record<CoachRenewalAlert["severity"], string> = {
  danger: "border-danger/30 bg-danger/5",
  warning: "border-warning/30 bg-warning/10",
  info: "border-accent/20 bg-accent/5"
};

const todaySessions = [
  {
    action: "ثبت حضور",
    href: "/coach/attendance",
    status: "در انتظار حضور",
    time: "۰۸:۳۰",
    title: "تمرین تکنیک با آراد"
  },
  {
    action: "مشاهده",
    href: "/coach/quests",
    status: "آماده شروع",
    time: "۱۲:۰۰",
    title: "کوئست استقامت نازنین"
  },
  {
    action: "جزئیات",
    href: "/coach/calendar",
    status: "زمان‌بندی شده",
    time: "۱۸:۱۵",
    title: "جلسه مرور برنامه هفتگی"
  }
];

const fallbackAlerts = [
  {
    description: "برای جلسه صبح، حضور هنوز ثبت نشده است.",
    href: "/coach/attendance",
    icon: "check" as const,
    tone: "danger" as const,
    title: "حضور ثبت‌نشده"
  },
  {
    description: "یک تمدید یا پرداخت نزدیک به موعد پیگیری است.",
    href: "/coach/athletes",
    icon: "clock" as const,
    tone: "warning" as const,
    title: "هشدار تمدید"
  },
  {
    description: "درخواست‌های دنبال‌کردن یا پیوستن را بررسی کن.",
    href: "/coach/follow-requests",
    icon: "users" as const,
    tone: "accent" as const,
    title: "درخواست‌های جدید"
  },
  {
    description: "برای لغو جلسه یا پیام مهم، این بخش محل یادآوری است.",
    href: "/coach/operations",
    icon: "message" as const,
    tone: "neutral" as const,
    title: "پیام مهم"
  }
];

export default function CoachDashboardPage() {
  return (
    <CoachAppShell title="امروز">
      <RequireRole allowedRoles={["COACH"]}>
        {({ accessToken, user }) => (
          <CoachDashboardContent accessToken={accessToken} user={user} />
        )}
      </RequireRole>
    </CoachAppShell>
  );
}

function CoachDashboardContent({
  accessToken,
  user
}: {
  accessToken: string;
  user: SafeUser;
}) {
  const [status, setStatus] = useState<CoachVerificationStatusResponse | null>(
    null
  );
  const [renewalAlerts, setRenewalAlerts] = useState<CoachRenewalAlert[]>([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  async function loadStatus() {
    setIsLoading(true);
    setError("");

    try {
      const nextStatus = await getCoachVerificationStatus(accessToken);
      setStatus(nextStatus);

      if (nextStatus.verification.status === "APPROVED") {
        const alerts = await listCoachRenewalAlerts(accessToken);
        setRenewalAlerts(alerts.items);
      } else {
        setRenewalAlerts([]);
      }
    } catch (statusError) {
      setError(
        statusError instanceof Error
          ? statusError.message
          : "وضعیت تایید مربی دریافت نشد."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  return (
    <div className="flex flex-col gap-3.5" dir="rtl">
      {isLoading ? (
        <div className="grid gap-3">
          <LoadingSkeleton className="h-20 w-full" />
          <LoadingSkeleton className="h-36 w-full" />
          <LoadingSkeleton className="h-44 w-full" />
        </div>
      ) : null}

      {!isLoading && error ? (
        <ErrorState
          action={<Button onClick={() => void loadStatus()}>تلاش دوباره</Button>}
          description={error}
          title="خطا"
        />
      ) : null}

      {!isLoading && status ? (
        <DashboardHome
          renewalAlerts={renewalAlerts}
          status={status}
          user={user}
        />
      ) : null}
    </div>
  );
}

function DashboardHome({
  renewalAlerts,
  status,
  user
}: {
  renewalAlerts: CoachRenewalAlert[];
  status: CoachVerificationStatusResponse;
  user: SafeUser;
}) {
  const router = useRouter();
  const [isVerificationModalOpen, setIsVerificationModalOpen] = useState(false);
  const isApproved = status.verification.status === "APPROVED";
  const displayName =
    status.coachProfile.publicName || user.displayName || "مربی";
  const nextAlert = renewalAlerts[0];
  const priorityAction = isApproved
    ? {
        description: nextAlert
          ? renewalAlertCopy[nextAlert.type].description
          : "جلسه بعدی امروز را مرور کن و حضور را بعد از پایان ثبت کن.",
        href: nextAlert ? `/coach/athletes/${nextAlert.relationshipId}` : "/coach/attendance",
        label: nextAlert ? "پیگیری هشدار" : "ثبت حضور",
        meta: "اقدام پیشنهادی امروز",
        title: nextAlert ? renewalAlertCopy[nextAlert.type].title : "آماده‌سازی جلسه بعدی"
      }
    : {
        description:
          "برای دعوت ورزشکار و مدیریت کوئست‌ها، احراز هویت مربی را تکمیل کن.",
        href: "/coach/verification",
        label: "تکمیل احراز هویت",
        meta: getVerificationStatusText(status.verification.status),
        title: "وضعیت حساب مربی"
      };

  function handleInviteAction() {
    if (isApproved) {
      router.push("/coach/athletes");
      return;
    }

    setIsVerificationModalOpen(true);
  }

  function handleVerificationRoute() {
    setIsVerificationModalOpen(false);
    router.push("/coach/verification");
  }

  return (
    <>
      <TodayHeader
        subtitle="نگاهی سریع به وضعیت امروز شما"
        title={`سلام ${displayName}`}
        verificationStatusText={
          isApproved
            ? undefined
            : getVerificationStatusText(status.verification.status)
        }
      />

      <PriorityCard
        actionHref={priorityAction.href}
        actionLabel={priorityAction.label}
        description={priorityAction.description}
        meta={priorityAction.meta}
        title={priorityAction.title}
      />

      {!isApproved ? <VerificationBanner status={status} /> : null}

      <TodaySessionsSection />

      <UrgentAlertsSection alerts={renewalAlerts} />

      <QuickActionsSection
        isApproved={isApproved}
        onInviteAction={handleInviteAction}
      />

      <VerificationRequiredModal
        open={isVerificationModalOpen}
        onClose={() => setIsVerificationModalOpen(false)}
        onConfirm={handleVerificationRoute}
      />
    </>
  );
}

function TodayHeader({
  subtitle,
  title,
  verificationStatusText
}: {
  subtitle: string;
  title: string;
  verificationStatusText?: string;
}) {
  return (
    <header className="pb-1 pt-1.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 text-right">
          <h1 className="font-heading text-xl font-bold text-foreground">
            {title}
          </h1>
          <p className="mt-1 text-ql-body text-secondary">{subtitle}</p>
          {verificationStatusText ? (
            <p className="mt-2 inline-flex rounded-full border border-warning/25 bg-warning/10 px-2.5 py-1 text-ql-meta font-semibold text-warning">
              {verificationStatusText}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-2" dir="ltr">
          <PassiveIconButton
            icon="bell"
            indicator
            label="اعلان‌ها، نمایشی"
          />
          <PassiveIconButton icon="calendar" label="تقویم، نمایشی" />
        </div>
      </div>
    </header>
  );
}

function PassiveIconButton({
  icon,
  indicator,
  label
}: {
  icon: VisualIconName;
  indicator?: boolean;
  label: string;
}) {
  return (
    <button
      aria-label={label}
      className="relative grid size-10 cursor-not-allowed place-items-center rounded-control border border-border bg-surface text-foreground shadow-soft"
      disabled
      type="button"
    >
      {indicator ? (
        <span className="absolute right-2.5 top-2 size-2.5 rounded-full bg-danger" />
      ) : null}
      <VisualIcon name={icon} />
    </button>
  );
}

function PriorityCard({
  actionHref,
  actionLabel,
  description,
  meta,
  title
}: {
  actionHref: string;
  actionLabel: string;
  description: string;
  meta: string;
  title: string;
}) {
  return (
    <Card className="border-accent/25 bg-accent/5 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 text-right">
          <p className="text-ql-meta font-semibold text-accent">{meta}</p>
          <h2 className="mt-1 font-heading text-lg font-bold text-foreground">
            {title}
          </h2>
          <p className="mt-1 text-ql-body leading-6 text-secondary">
            {description}
          </p>
        </div>
        <Link
          className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-control bg-action px-4 text-ql-meta font-semibold text-white shadow-soft"
          href={actionHref}
        >
          {actionLabel}
        </Link>
      </div>
    </Card>
  );
}

function TodaySessionsSection() {
  return (
    <DashboardSection
      action={
        <Link className="text-ql-meta font-semibold text-action" href="/coach/calendar">
          تقویم
        </Link>
      }
      title="جلسات امروز"
    >
      <Card className="p-0">
        <div className="divide-y divide-border/70">
          {todaySessions.map((session) => (
            <SessionRow key={`${session.time}-${session.title}`} session={session} />
          ))}
        </div>
      </Card>
    </DashboardSection>
  );
}

function SessionRow({ session }: { session: (typeof todaySessions)[number] }) {
  return (
    <div className="grid grid-cols-[auto_1fr] gap-3 p-3.5 sm:grid-cols-[auto_1fr_auto] sm:items-center">
      <div className="rounded-control border border-border bg-surface-soft px-3 py-2 text-center">
        <p className="font-heading text-base font-bold text-foreground" dir="ltr">
          {session.time}
        </p>
      </div>
      <div className="min-w-0 text-right">
        <p className="text-ql-card-title text-foreground">{session.title}</p>
        <p className="mt-1 text-ql-meta text-secondary">{session.status}</p>
      </div>
      <Link
        className="col-span-2 inline-flex min-h-9 items-center justify-center rounded-control border border-border bg-surface px-3 text-ql-meta font-semibold text-foreground shadow-soft sm:col-span-1"
        href={session.href}
      >
        {session.action}
      </Link>
    </div>
  );
}

function UrgentAlertsSection({ alerts }: { alerts: CoachRenewalAlert[] }) {
  const visibleRenewalAlerts = alerts.slice(0, 2);

  return (
    <DashboardSection title="هشدارهای فوری">
      <div className="grid gap-2.5">
        {fallbackAlerts.slice(0, visibleRenewalAlerts.length ? 2 : 4).map((alert) => (
          <StaticAlertItem alert={alert} key={alert.title} />
        ))}
        {visibleRenewalAlerts.map((alert) => (
          <RenewalAlertItem alert={alert} key={alert.id} />
        ))}
      </div>
    </DashboardSection>
  );
}

function StaticAlertItem({ alert }: { alert: (typeof fallbackAlerts)[number] }) {
  return (
    <Link href={alert.href}>
      <Card className={`${toneCardClass(alert.tone)} p-3.5`}>
        <div className="flex items-start gap-3">
          <span
            className={`grid size-10 shrink-0 place-items-center rounded-control ${toneIconClass(alert.tone)}`}
          >
            <VisualIcon className="size-4" name={alert.icon} />
          </span>
          <div className="min-w-0 flex-1 text-right">
            <p className="text-ql-card-title text-foreground">{alert.title}</p>
            <p className="mt-1 text-ql-body leading-6 text-secondary">
              {alert.description}
            </p>
          </div>
        </div>
      </Card>
    </Link>
  );
}

function RenewalAlertItem({ alert }: { alert: CoachRenewalAlert }) {
  const copy = renewalAlertCopy[alert.type];

  return (
    <Card className={`${severityCardClasses[alert.severity]} p-3.5`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 text-right">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-ql-card-title text-foreground">{copy.title}</p>
            <Badge tone={severityTones[alert.severity]}>
              {severityLabels[alert.severity]}
            </Badge>
          </div>
          <p className="mt-2 text-ql-body leading-6 text-secondary">
            {copy.description}
          </p>
          <div className="mt-2 flex flex-wrap gap-2 text-ql-meta text-muted">
            <span>{alert.athlete.localDisplayName}</span>
            <span>{alert.sportDiscipline.nameFa}</span>
            {alert.remainingSessions !== null ? (
              <span>{toPersianNumber(alert.remainingSessions)} جلسه باقی مانده</span>
            ) : null}
          </div>
        </div>
        <Link
          className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-control border border-border bg-surface px-3 text-ql-meta font-semibold text-foreground shadow-soft"
          href={`/coach/athletes/${alert.relationshipId}`}
        >
          پیگیری
        </Link>
      </div>
    </Card>
  );
}

function QuickActionsSection({
  isApproved,
  onInviteAction
}: {
  isApproved: boolean;
  onInviteAction: () => void;
}) {
  return (
    <DashboardSection title="اقدام‌های سریع">
      <div className="grid grid-cols-2 gap-2.5">
        <QuickActionLink
          disabled={!isApproved}
          href={isApproved ? "/coach/quests/new" : undefined}
          icon="plus"
          label={isApproved ? "شروع" : "قفل"}
          title="ساخت کوئست"
        />
        <button
          className="rounded-card border border-border bg-surface p-3.5 text-right shadow-surface transition-colors hover:border-action disabled:cursor-not-allowed disabled:opacity-70"
          onClick={onInviteAction}
          type="button"
        >
          <QuickActionContent
            icon="users"
            label={isApproved ? "دعوت" : "نیازمند احراز هویت"}
            title="دعوت ورزشکار"
          />
        </button>
        <QuickActionLink
          disabled={!isApproved}
          href={isApproved ? "/coach/calendar" : undefined}
          icon="calendar"
          label={isApproved ? "نمای روز" : "قفل"}
          title="مشاهده تقویم"
        />
        <QuickActionLink
          href="/coach/operations"
          icon="file"
          label="ورود"
          title="داشبورد عملیات"
        />
      </div>
    </DashboardSection>
  );
}

function QuickActionLink({
  disabled,
  href,
  icon,
  label,
  title
}: {
  disabled?: boolean;
  href?: string;
  icon: VisualIconName;
  label: string;
  title: string;
}) {
  const content = (
    <Card className="p-3.5 transition-colors hover:border-action">
      <QuickActionContent icon={icon} label={label} title={title} />
    </Card>
  );

  if (disabled || !href) {
    return <div className="opacity-75">{content}</div>;
  }

  return <Link href={href}>{content}</Link>;
}

function QuickActionContent({
  icon,
  label,
  title
}: {
  icon: VisualIconName;
  label: string;
  title: string;
}) {
  return (
    <span className="flex items-start gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-control bg-surface-soft text-action">
        <VisualIcon className="size-4" name={icon} />
      </span>
      <span className="min-w-0 text-right">
        <span className="block text-ql-card-title text-foreground">{title}</span>
        <span className="mt-1 block text-ql-meta text-action">{label}</span>
      </span>
    </span>
  );
}

function VerificationBanner({
  status
}: {
  status: CoachVerificationStatusResponse;
}) {
  return (
    <Card className="border-warning/25 bg-warning/5 p-4">
      <p className="text-ql-card-title text-foreground">
        احراز هویت مربی لازم است
      </p>
      <p className="mt-2 text-ql-body leading-6 text-secondary">
        برای استفاده از امکانات عملیاتی، مدارک مربی باید تایید شود.
      </p>
      {status.verification.reviewReason ? (
        <p className="mt-3 text-ql-body leading-6 text-secondary">
          دلیل بررسی: {status.verification.reviewReason}
        </p>
      ) : null}
    </Card>
  );
}

function VerificationRequiredModal({
  onClose,
  onConfirm,
  open
}: {
  onClose: () => void;
  onConfirm: () => void;
  open: boolean;
}) {
  return (
    <Modal
      description="برای دعوت ورزشکار و استفاده از امکانات عملیاتی، ابتدا مدارک و اطلاعات مربی را تکمیل کن."
      footer={
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={onClose}>
            بعدا
          </Button>
          <Button onClick={onConfirm}>احراز هویت</Button>
        </div>
      }
      open={open}
      title="احراز هویت مربی لازم است"
    />
  );
}

function DashboardSection({
  action,
  children,
  title
}: {
  action?: ReactNode;
  children: ReactNode;
  title: string;
}) {
  return (
    <section className="grid gap-2.5">
      <div className="flex items-center justify-between gap-3 px-1">
        <h2 className="text-ql-card-title text-foreground">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function toneCardClass(tone: Tone) {
  const classes: Record<Tone, string> = {
    accent: "border-accent/20 bg-accent/5",
    danger: "border-danger/25 bg-danger/5",
    neutral: "border-border bg-surface",
    success: "border-success/20 bg-success/5",
    warning: "border-warning/25 bg-warning/5"
  };

  return classes[tone];
}

function toneIconClass(tone: Tone) {
  const classes: Record<Tone, string> = {
    accent: "bg-accent/10 text-accent",
    danger: "bg-danger/10 text-danger",
    neutral: "bg-surface-soft text-secondary",
    success: "bg-success/10 text-success",
    warning: "bg-warning/10 text-warning"
  };

  return classes[tone];
}

function VisualIcon({
  className = "size-5",
  name
}: {
  className?: string;
  name: VisualIconName;
}) {
  const paths: Record<VisualIconName, string> = {
    bell: "M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4",
    calendar:
      "M8 2v4M16 2v4M4 9h16M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z",
    check: "M20 6 9 17l-5-5",
    clock: "M12 6v6l4 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
    file: "M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7l-5-5ZM14 2v5h5M8 13h8M8 17h5",
    message:
      "M21 12a8 8 0 0 1-8 8H7l-4 2 1.5-4A8 8 0 1 1 21 12ZM8 11h8M8 15h5",
    plus: "M12 5v14M5 12h14",
    spark:
      "M12 2l1.8 5.2L19 9l-5.2 1.8L12 16l-1.8-5.2L5 9l5.2-1.8L12 2ZM5 15l.9 2.6L8.5 18l-2.6.9L5 21.5l-.9-2.6L1.5 18l2.6-.9L5 15Z",
    users:
      "M16 20a4 4 0 0 0-8 0M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM22 20a3.5 3.5 0 0 0-5-3.2M17 5.2a3 3 0 0 1 0 5.6"
  };

  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        d={paths[name]}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.9"
      />
    </svg>
  );
}

function toPersianNumber(value: number) {
  return new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 0 }).format(
    value
  );
}

function getVerificationStatusText(status: VerificationStatus) {
  return verificationStatusLabels[status] ?? "وضعیت نامشخص";
}

