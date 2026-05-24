"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { RequireRole } from "../../../components/auth";
import { ProfileAvatar } from "../../../components/profile/ProfileAvatar";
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

type DashboardCard = {
  title: string;
  description: string;
  href?: string;
  gated?: boolean;
};

type VisualIconName =
  | "bell"
  | "calendar"
  | "check"
  | "clock"
  | "file"
  | "spark"
  | "users";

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
    description: "این رابطه فعال محدودیت دسترسی دارد."
  },
  ACCESS_ENDED: {
    title: "دسترسی پایان یافته",
    description: "دسترسی این رابطه فعال پایان یافته است."
  },
  RENEWAL_REQUIRED: {
    title: "تمدید لازم است",
    description: "این رابطه فعال نیاز به تمدید دارد."
  },
  NEAR_END: {
    title: "نزدیک پایان دوره",
    description: "این رابطه به پایان بسته یا دوره نزدیک شده است."
  },
  PERIOD_ENDED: {
    title: "دوره فعلی پایان یافته",
    description: "دوره فعلی این رابطه به پایان رسیده است."
  },
  LOW_SESSIONS: {
    title: "جلسات کمی باقی مانده",
    description: "از بسته این ورزشکار دو جلسه یا کمتر باقی مانده است."
  }
};

const severityLabels: Record<CoachRenewalAlert["severity"], string> = {
  danger: "فوری",
  warning: "نیازمند توجه",
  info: "اطلاع"
};

const severityTones: Record<
  CoachRenewalAlert["severity"],
  "neutral" | "accent" | "warning" | "danger"
> = {
  danger: "danger",
  warning: "warning",
  info: "accent"
};

const severityCardClasses: Record<CoachRenewalAlert["severity"], string> = {
  danger: "border-danger/30 bg-danger/5",
  warning: "border-warning/30 bg-warning/10",
  info: "border-accent/20 bg-accent/5"
};

const workspaceCards: DashboardCard[] = [
  {
    title: "ورزشکاران",
    description: "مدیریت رابطه‌ها و اطلاعات پایه ورزشکاران.",
    href: "/coach/athletes",
    gated: true
  },
  {
    title: "مدیریت کوئست‌ها",
    description: "مدیریت کوئست‌ها و جلسه‌های هر کوئست.",
    href: "/coach/quests",
    gated: true
  },
  {
    title: "ساخت کوئست",
    description: "ساخت کوئست عمومی یا اختصاصی برای مسیر تمرین.",
    href: "/coach/quests/new",
    gated: true
  },
  {
    title: "احراز هویت",
    description: "وضعیت مدارک و بررسی حساب مربی.",
    href: "/coach/verification"
  }
];

const coachDashboardVisualFallback = {
  kpis: [
    { icon: "calendar", label: "جلسه امروز", value: "۲", tone: "warning" },
    { icon: "check", label: "حضور ثبت‌نشده", value: "۵", tone: "accent" },
    { icon: "users", label: "ورزشکار فعال", value: "۳", tone: "success" },
    { icon: "clock", label: "تمدید نزدیک", value: "۲", tone: "neutral" }
  ],
  reminders: [
    {
      description: "برای جلوگیری از محدودیت دسترسی",
      icon: "spark",
      title: "تمدید ۲ ورزشکار در ۳ روز آینده",
      tone: "warning"
    },
    {
      description: "لطفا حضور را ثبت کنید",
      icon: "users",
      title: "۵ جلسه حضور ثبت نشده",
      tone: "danger"
    }
  ],
  quickActions: [
    {
      description: "ساخت کوئست و سپس مدیریت جلسه‌های کوئست",
      href: "/coach/quests/new",
      label: "ساخت",
      title: "ساخت کوئست"
    },
    {
      description: "مدیریت رابطه‌ها و بسته‌ها",
      href: "/coach/athletes",
      label: "مشاهده",
      title: "ورزشکاران"
    }
  ]
} satisfies {
  kpis: Array<{
    icon: VisualIconName;
    label: string;
    tone: "accent" | "success" | "warning" | "neutral";
    value: string;
  }>;
  reminders: Array<{
    description: string;
    icon: VisualIconName;
    title: string;
    tone: "danger" | "warning";
  }>;
  quickActions: Array<{
    description: string;
    href: string;
    label: string;
    title: string;
  }>;
};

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
    <div className="flex flex-col gap-3.5">
      {isLoading ? (
        <div className="grid gap-3">
          <LoadingSkeleton className="h-[4.5rem] w-full" />
          <LoadingSkeleton className="h-44 w-full" />
          <LoadingSkeleton className="h-24 w-full" />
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
    status.coachProfile.publicName ||
    user.displayName ||
    status.coachProfile.phone ||
    "مربی";
  const nextAlert = renewalAlerts[0];
  const priorityAction = isApproved
    ? {
        href: "/coach/quests",
        label: "مدیریت کوئست‌ها",
        meta: "اقدام بعدی",
        title: nextAlert ? renewalAlertCopy[nextAlert.type].title : "کوئست‌ها",
        description: nextAlert
          ? renewalAlertCopy[nextAlert.type].description
          : "یک کوئست تازه بساز یا جلسه‌های کوئست‌ها را مدیریت کن."
      }
    : {
        href: "/coach/verification",
        label: "تکمیل احراز هویت",
        meta: getVerificationStatusText(status.verification.status),
        title: "وضعیت حساب",
        description:
          "برای دعوت ورزشکار و مدیریت کوئست‌ها، احراز هویت را تکمیل کن."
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
      <ProfileGreeting
        avatarUrl={user.avatarUrl}
        iconActions={<PassiveHeaderActions />}
        isVerified={isApproved}
        subtitle="نگاهی سریع به وضعیت امروز شما"
        title={displayName}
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

      <DashboardSection title="خلاصه وضعیت">
        <div className="grid grid-cols-4 gap-2.5">
          <MetricCard {...coachDashboardVisualFallback.kpis[0]} />
          <MetricCard {...coachDashboardVisualFallback.kpis[1]} />
          <MetricCard
            icon="users"
            label="رشته‌ها"
            tone="success"
            value={toPersianNumber(status.selectedDisciplines.length)}
          />
          <MetricCard
            icon="file"
            label="مدارک"
            tone="neutral"
            value={toPersianNumber(status.documents.length)}
          />
        </div>
      </DashboardSection>

      {isApproved ? <RenewalAlertsSection alerts={renewalAlerts} /> : null}

      <DashboardSection title="اقدام‌های سریع">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            className="min-h-[5.25rem] rounded-card border border-border bg-white p-3.5 text-right shadow-surface transition-colors hover:border-action disabled:cursor-not-allowed disabled:opacity-70"
            onClick={handleInviteAction}
            type="button"
          >
            <span className="block text-ql-card-title text-foreground">
              افزودن ورزشکار
            </span>
            <span className="mt-2 block text-ql-meta text-action">
              {isApproved ? "ورود" : "نیازمند احراز هویت"}
            </span>
          </button>
          <QuickLink
            disabled={!isApproved}
            href={isApproved ? coachDashboardVisualFallback.quickActions[0].href : undefined}
            label={isApproved ? coachDashboardVisualFallback.quickActions[0].label : "قفل"}
            title="ساخت کوئست"
          />
        </div>
      </DashboardSection>

      <DashboardSection title="فضای کاری">
        <div className="grid gap-3">
          {workspaceCards.map((card) => (
            <WorkspaceCard
              card={card}
              isApproved={isApproved}
              key={card.title}
              onLocked={() => setIsVerificationModalOpen(true)}
            />
          ))}
        </div>
      </DashboardSection>

      <VerificationRequiredModal
        open={isVerificationModalOpen}
        onClose={() => setIsVerificationModalOpen(false)}
        onConfirm={handleVerificationRoute}
      />
    </>
  );
}

function ProfileGreeting({
  avatarUrl,
  iconActions,
  isVerified,
  subtitle,
  title,
  verificationStatusText
}: {
  avatarUrl?: string | null;
  iconActions?: ReactNode;
  isVerified: boolean;
  subtitle: string;
  title: string;
  verificationStatusText?: string;
}) {
  return (
    <header className="grid gap-4 pb-1 pt-1.5" dir="rtl">
      <div className="flex items-center justify-between gap-3">
        <div className="relative shrink-0">
          <Link
            aria-label="پروفایل مربی"
            className="block rounded-full outline-none focus-visible:ring-2 focus-visible:ring-action focus-visible:ring-offset-2"
            href="/coach/profile"
          >
            <ProfileAvatar
              avatarUrl={avatarUrl}
              imageAlt="تصویر پروفایل مربی"
              name={title}
            />
          </Link>
          {isVerified ? <VerifiedCheckBadge /> : null}
        </div>
        <div className="flex items-center gap-2" dir="ltr">{iconActions}</div>
      </div>
      <div className="text-right">
        <h2 className="font-heading text-xl font-bold text-foreground">
          سلام {title}
        </h2>
        <p className="mt-1 text-ql-body text-secondary">{subtitle}</p>
        {verificationStatusText ? (
          <p className="mt-2 inline-flex rounded-full border border-warning/25 bg-warning/10 px-2.5 py-1 text-ql-meta font-semibold text-warning">
            {verificationStatusText}
          </p>
        ) : null}
      </div>
    </header>
  );
}

function VerifiedCheckBadge() {
  return (
    <span
      aria-label="حساب تایید شده"
      className="absolute -bottom-0.5 -left-0.5 grid size-5 place-items-center rounded-full bg-blue-600 text-white shadow-soft ring-2 ring-white"
      title="حساب تایید شده"
    >
      <VisualIcon className="size-3" name="check" />
    </span>
  );
}

function PassiveHeaderActions() {
  return (
    <>
      <button
        aria-label="اعلان‌ها، نمایشی"
        className="relative grid size-10 cursor-not-allowed place-items-center rounded-control bg-white text-foreground shadow-soft"
        disabled
        type="button"
      >
        <span className="absolute right-2.5 top-2 size-2.5 rounded-full bg-danger" />
        <VisualIcon name="bell" />
      </button>
      <button
        aria-label="تقویم، نمایشی"
        className="grid size-10 cursor-not-allowed place-items-center rounded-control bg-white text-foreground shadow-soft"
        disabled
        type="button"
      >
        <VisualIcon name="calendar" />
      </button>
    </>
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
    <Card className="relative isolate min-h-[10.75rem] overflow-hidden border-priority/20 bg-priority p-5 text-white shadow-surface">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_18%_18%,rgba(16,169,154,0.28),transparent_30%),linear-gradient(145deg,#071426_0%,#0d2036_58%,#071426_100%)]" />
      <div className="absolute -bottom-14 -left-8 -z-10 size-40 rounded-full bg-white/8 blur-2xl" />
      <div className="flex min-h-[8.2rem] flex-col justify-between gap-4">
        <div>
          <p className="text-ql-meta text-white/70">{meta}</p>
          <h2 className="mt-2 font-heading text-xl font-bold">{title}</h2>
          <p className="mt-2 max-w-[18rem] text-ql-body leading-7 text-white/74">
            {description}
          </p>
        </div>
        <Link
          className="inline-flex min-h-10 w-fit items-center justify-center rounded-control bg-action px-4 text-ql-meta font-semibold text-white shadow-soft"
          href={actionHref}
        >
          {actionLabel}
        </Link>
      </div>
    </Card>
  );
}

function RenewalAlertsSection({ alerts }: { alerts: CoachRenewalAlert[] }) {
  const visibleAlerts = alerts.slice(0, 3);

  return (
    <DashboardSection
      action={<Link className="text-ql-meta font-semibold text-action" href="/coach/athletes">مشاهده همه</Link>}
      title="یادآوری‌ها"
    >
      {visibleAlerts.length ? (
        <div className="grid gap-3">
          {visibleAlerts.map((alert) => (
            <RenewalAlertItem alert={alert} key={alert.id} />
          ))}
        </div>
      ) : (
        <div className="grid gap-2.5">
          {coachDashboardVisualFallback.reminders.map((item) => (
            <VisualReminderItem item={item} key={item.title} />
          ))}
        </div>
      )}
    </DashboardSection>
  );
}

function VisualReminderItem({
  item
}: {
  item: (typeof coachDashboardVisualFallback.reminders)[number];
}) {
  const toneClass =
    item.tone === "danger"
      ? "bg-danger text-white"
      : "bg-warning text-white";

  return (
    <Card className="bg-white p-3.5">
      <div className="flex items-center gap-3">
        <span className={`grid size-10 shrink-0 place-items-center rounded-control ${toneClass}`}>
          <VisualIcon name={item.icon} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-ql-card-title text-foreground">{item.title}</p>
          <p className="mt-0.5 truncate text-ql-meta text-secondary">
            {item.description}
          </p>
        </div>
        <span className="text-xl text-muted">›</span>
      </div>
    </Card>
  );
}

function RenewalAlertItem({ alert }: { alert: CoachRenewalAlert }) {
  const copy = renewalAlertCopy[alert.type];

  return (
    <Card className={`${severityCardClasses[alert.severity]} p-4`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-ql-card-title text-foreground">{copy.title}</p>
            <Badge tone={severityTones[alert.severity]}>
              {severityLabels[alert.severity]}
            </Badge>
          </div>
          <p className="mt-2 text-ql-body text-secondary">
            {copy.description}
          </p>
          <div className="mt-3 flex flex-wrap gap-2 text-ql-meta text-muted">
            <span>{alert.athlete.localDisplayName}</span>
            <span>{alert.sportDiscipline.nameFa}</span>
            {alert.remainingSessions !== null ? (
              <span>{alert.remainingSessions} جلسه باقی مانده</span>
            ) : null}
          </div>
        </div>
        <Link
          className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-control border border-border bg-white px-3 text-ql-meta font-semibold text-foreground"
          href={`/coach/athletes/${alert.relationshipId}`}
        >
          مشاهده
        </Link>
      </div>
    </Card>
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
      <p className="mt-2 text-ql-body text-secondary">
        برای استفاده از امکانات عملیاتی، مدارک مربی باید تایید شود.
      </p>
      {status.verification.reviewReason ? (
        <p className="mt-3 text-ql-body text-secondary">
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

function MetricCard({
  icon,
  label,
  tone,
  value
}: {
  icon: VisualIconName;
  label: ReactNode;
  tone: "accent" | "success" | "warning" | "neutral";
  value: ReactNode;
}) {
  const toneClass: Record<typeof tone, string> = {
    accent: "bg-accent/10 text-accent ring-accent/15",
    neutral: "bg-slate-100 text-slate-600 ring-slate-200",
    success: "bg-success/10 text-success ring-success/15",
    warning: "bg-warning/10 text-warning ring-warning/15"
  };

  return (
    <Card className="min-h-[7.1rem] p-2.5 text-center">
      <span className={`mx-auto mb-2 grid size-9 place-items-center rounded-full ring-1 ${toneClass[tone]}`}>
        <VisualIcon className="size-4" name={icon} />
      </span>
      <p className="line-clamp-1 font-heading text-lg font-bold text-foreground" dir="auto">
        {value}
      </p>
      <p className="mt-1 text-ql-meta text-secondary">{label}</p>
    </Card>
  );
}

function QuickLink({
  disabled,
  href,
  label,
  title
}: {
  disabled?: boolean;
  href?: string;
  label: string;
  title: string;
}) {
  const content = (
    <Card className="min-h-[5.4rem] p-4 transition-colors hover:border-action">
      <p className="text-ql-card-title text-foreground">{title}</p>
      <p className="mt-2 text-ql-meta text-action">{label}</p>
    </Card>
  );

  if (disabled || !href) {
    return <div className="opacity-75">{content}</div>;
  }

  return <Link href={href}>{content}</Link>;
}

function WorkspaceCard({
  card,
  isApproved,
  onLocked
}: {
  card: DashboardCard;
  isApproved: boolean;
  onLocked: () => void;
}) {
  const isLocked = card.gated && !isApproved;

  if (isLocked) {
    return (
      <button className="text-right" onClick={onLocked} type="button">
        <WorkspaceCardContent card={card} actionLabel="نیازمند احراز هویت" />
      </button>
    );
  }

  if (card.href) {
    return (
      <Link href={card.href}>
        <WorkspaceCardContent card={card} actionLabel="ورود" />
      </Link>
    );
  }

  return <WorkspaceCardContent card={card} actionLabel="به‌زودی" />;
}

function WorkspaceCardContent({
  actionLabel,
  card
}: {
  actionLabel: string;
  card: DashboardCard;
}) {
  return (
    <Card className="p-4 transition-colors hover:border-action">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-ql-card-title text-foreground">{card.title}</p>
          <p className="mt-1 text-ql-body text-secondary">{card.description}</p>
        </div>
        <span className="shrink-0 text-ql-meta font-semibold text-action">
          {actionLabel}
        </span>
      </div>
    </Card>
  );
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
    spark: "M12 2l1.8 5.2L19 9l-5.2 1.8L12 16l-1.8-5.2L5 9l5.2-1.8L12 2ZM5 15l.9 2.6L8.5 18l-2.6.9L5 21.5l-.9-2.6L1.5 18l2.6-.9L5 15Z",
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
  return new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 0 }).format(value);
}

function getVerificationStatusText(status: VerificationStatus) {
  return verificationStatusLabels[status] ?? "وضعیت نامشخص";
}
