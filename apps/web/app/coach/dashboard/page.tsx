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
  Modal,
  PageHeader
} from "../../../components/ui";
import {
  getCoachVerificationStatus,
  listCoachRenewalAlerts,
  type CoachRenewalAlert,
  type CoachVerificationStatusResponse
} from "../../../lib/auth-client";

type VerificationStatus =
  CoachVerificationStatusResponse["verification"]["status"];

type DashboardCard = {
  title: string;
  description: string;
  href?: string;
  gated?: boolean;
};

const statusLabels: Record<VerificationStatus, string> = {
  DRAFT: "پیش‌نویس",
  PENDING_REVIEW: "در انتظار بررسی",
  NEEDS_MORE_INFO: "نیاز به اطلاعات بیشتر",
  APPROVED: "تایید شده",
  REJECTED: "رد شده",
  SUSPENDED: "تعلیق شده"
};

const statusTones: Record<
  VerificationStatus,
  "neutral" | "success" | "warning" | "danger"
> = {
  DRAFT: "neutral",
  PENDING_REVIEW: "warning",
  NEEDS_MORE_INFO: "warning",
  APPROVED: "success",
  REJECTED: "danger",
  SUSPENDED: "danger"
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

const quickActions = [
  "افزودن ورزشکار",
  "ساخت جلسه",
  "ثبت حضور",
  "ارسال پیام"
];

const todayOverview = [
  "جلسات امروز",
  "ورزشکاران فعال",
  "پیام‌های خوانده‌نشده",
  "نیازمند پیگیری"
];

const workspaceCards: DashboardCard[] = [
  {
    title: "ورزشکاران",
    description:
      "مدیریت فهرست ورزشکاران، اطلاعات پایه و وضعیت ارتباط از این بخش شروع می‌شود.",
    href: "/coach/athletes",
    gated: true
  },
  {
    title: "جلسات",
    description:
      "ساخت، زمان‌بندی و مرور جلسه‌های تمرینی بعدا از اینجا انجام می‌شود."
  },
  {
    title: "حضور و غیاب",
    description:
      "ثبت حضور، غیبت و پیگیری جلسه‌ها در مرحله بعد فعال می‌شود."
  },
  {
    title: "پیام‌ها",
    description:
      "ارتباط ساده با ورزشکاران و اعلان‌های کاری بعدا اینجا قرار می‌گیرد."
  }
];

export default function CoachDashboardPage() {
  return (
    <CoachAppShell title="مرکز مربی">
      <RequireRole allowedRoles={["COACH"]}>
        {({ accessToken }) => (
          <CoachDashboardContent accessToken={accessToken} />
        )}
      </RequireRole>
    </CoachAppShell>
  );
}

function CoachDashboardContent({ accessToken }: { accessToken: string }) {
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
    <div className="flex flex-col gap-section">
      {isLoading ? (
        <div className="grid gap-3">
          <LoadingSkeleton />
          <LoadingSkeleton className="h-40 w-full" />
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
        <DashboardHome renewalAlerts={renewalAlerts} status={status} />
      ) : null}
    </div>
  );
}

function DashboardHome({
  renewalAlerts,
  status
}: {
  renewalAlerts: CoachRenewalAlert[];
  status: CoachVerificationStatusResponse;
}) {
  const router = useRouter();
  const [isVerificationModalOpen, setIsVerificationModalOpen] = useState(false);
  const isApproved = status.verification.status === "APPROVED";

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
      <PageHeader
        kicker="مرکز مربی"
        title="مرکز مربی"
        description="مدیریت ورزشکاران، جلسات و وضعیت کاری از اینجا شروع می‌شود."
        action={<StatusBadge status={status} />}
      />

      {!isApproved ? <VerificationBanner status={status} /> : null}

      <LinkButton href="/coach/verification">
        مشاهده وضعیت احراز هویت
      </LinkButton>

      {isApproved ? <RenewalAlertsSection alerts={renewalAlerts} /> : null}

      <DashboardSection title="اقدام‌های سریع">
        <div className="grid gap-3 sm:grid-cols-2">
          {quickActions.map((title, index) => {
            const isInviteAction = index === 0;

            return (
              <button
                className="min-h-20 rounded-card border border-border bg-surface-soft p-card text-right transition-colors hover:border-action disabled:cursor-not-allowed disabled:opacity-75"
                disabled={!isInviteAction}
                key={title}
                onClick={isInviteAction ? handleInviteAction : undefined}
                type="button"
              >
                <span className="block text-ql-card-title text-foreground">
                  {title}
                </span>
                <span className="mt-2 inline-flex rounded-badge border border-border bg-surface px-2 text-ql-badge text-secondary">
                  {isInviteAction ? (isApproved ? "ورود" : "احراز هویت") : "به‌زودی"}
                </span>
              </button>
            );
          })}
        </div>
      </DashboardSection>

      <DashboardSection title="نمای امروز">
        <div className="grid gap-3 sm:grid-cols-2">
          {todayOverview.map((title) => (
            <Card key={title}>
              <p className="text-ql-card-title text-foreground">{title}</p>
              <p className="mt-2 text-ql-body text-secondary">
                هنوز داده‌ای نمایش داده نمی‌شود.
              </p>
            </Card>
          ))}
        </div>
      </DashboardSection>

      <DashboardSection title="فضای کاری">
        <div className="grid gap-3 sm:grid-cols-2">
          {workspaceCards.map((card) => {
            if (card.href && (!card.gated || isApproved)) {
              return (
                <Link href={card.href} key={card.title}>
                  <Card className="transition-colors hover:border-action">
                    <WorkspaceCardContent card={card} actionLabel="ورود" />
                  </Card>
                </Link>
              );
            }

            if (card.gated) {
              return (
                <button
                  className="text-right"
                  key={card.title}
                  onClick={() => setIsVerificationModalOpen(true)}
                  type="button"
                >
                  <Card className="transition-colors hover:border-action">
                    <WorkspaceCardContent card={card} actionLabel="نیازمند احراز هویت" />
                  </Card>
                </button>
              );
            }

            return (
              <Card className="opacity-80" key={card.title}>
                <WorkspaceCardContent card={card} actionLabel="در مرحله بعد فعال می‌شود." />
              </Card>
            );
          })}
        </div>
      </DashboardSection>

      <Card className="border-accent/20 bg-accent/10">
        <p className="text-ql-body text-secondary">
          با تکمیل ماژول‌های ورزشکاران و جلسات، این صفحه به مرکز عملیاتی مربی تبدیل می‌شود.
        </p>
      </Card>

      <VerificationRequiredModal
        open={isVerificationModalOpen}
        onClose={() => setIsVerificationModalOpen(false)}
        onConfirm={handleVerificationRoute}
      />
    </>
  );
}

function RenewalAlertsSection({ alerts }: { alerts: CoachRenewalAlert[] }) {
  const visibleAlerts = alerts.slice(0, 3);

  return (
    <DashboardSection title="هشدارهای تمدید و دسترسی">
      {visibleAlerts.length ? (
        <div className="grid gap-3">
          {visibleAlerts.map((alert) => (
            <RenewalAlertItem alert={alert} key={alert.id} />
          ))}
        </div>
      ) : (
        <Card className="bg-surface-soft">
          <p className="text-ql-body text-secondary">
            هشداری برای تمدید یا دسترسی نداری.
          </p>
        </Card>
      )}
    </DashboardSection>
  );
}

function RenewalAlertItem({ alert }: { alert: CoachRenewalAlert }) {
  const copy = renewalAlertCopy[alert.type];

  return (
    <Card className={severityCardClasses[alert.severity]}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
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
            {alert.currentPeriodEndsAt ? (
              <span>پایان دوره: {formatDate(alert.currentPeriodEndsAt)}</span>
            ) : null}
          </div>
        </div>
        <Link
          className="inline-flex min-h-10 items-center justify-center rounded-control border border-border bg-surface px-3 text-ql-meta font-semibold text-foreground"
          href={`/coach/athletes/${alert.relationshipId}`}
        >
          مشاهده ورزشکار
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
    <Card className="border-warning/30 bg-warning/10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-ql-card-title text-foreground">
            احراز هویت مربی لازم است
          </p>
          <p className="mt-2 text-ql-body text-secondary">
            برای استفاده از امکانات عملیاتی مثل دعوت ورزشکار، احراز هویت مربی لازم است.
          </p>
          {status.verification.reviewReason ? (
            <p className="mt-3 text-ql-body text-secondary">
              دلیل بررسی: {status.verification.reviewReason}
            </p>
          ) : null}
        </div>

      </div>
    </Card>
  );
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium"
  }).format(new Date(value));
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
            بعداً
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
  children,
  title
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <section className="grid gap-3">
      <h2 className="text-ql-card-title text-foreground">{title}</h2>
      {children}
    </section>
  );
}

function WorkspaceCardContent({
  actionLabel,
  card
}: {
  actionLabel: string;
  card: DashboardCard;
}) {
  return (
    <>
      <p className="text-ql-card-title text-foreground">{card.title}</p>
      <p className="mt-2 text-ql-body text-secondary">{card.description}</p>
      <p className="mt-3 text-ql-body font-medium text-action">{actionLabel}</p>
    </>
  );
}

function StatusBadge({
  status
}: {
  status: CoachVerificationStatusResponse;
}) {
  return (
    <Badge tone={statusTones[status.verification.status]}>
      {statusLabels[status.verification.status]}
    </Badge>
  );
}

function LinkButton({
  children,
  href
}: {
  children: ReactNode;
  href: string;
}) {
  return (
    <Link
      className="inline-flex min-h-control w-full items-center justify-center rounded-control bg-action px-card text-ql-body font-semibold text-white"
      href={href}
    >
      {children}
    </Link>
  );
}

