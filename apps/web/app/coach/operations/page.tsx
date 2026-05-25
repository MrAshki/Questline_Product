"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { RequireRole } from "../../../components/auth";
import { ProfileAvatar } from "../../../components/profile/ProfileAvatar";
import { CoachAppShell } from "../../../components/shells";
import {
  Badge,
  Button,
  Card,
  ErrorState,
  LoadingSkeleton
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

type OperationCard = {
  title: string;
  description: string;
  href: string;
  gated?: boolean;
};

const verificationStatusLabels: Partial<Record<VerificationStatus, string>> = {
  DRAFT: "تکمیل نشده",
  PENDING_REVIEW: "در انتظار بررسی",
  NEEDS_MORE_INFO: "نیاز به تکمیل",
  REJECTED: "رد شده",
  SUSPENDED: "تعلیق شده"
};

const operationCards: OperationCard[] = [
  {
    title: "ورزشکاران",
    description: "دعوت، رابطه‌ها و وضعیت ورزشکاران.",
    href: "/coach/athletes",
    gated: true
  },
  {
    title: "جلسات",
    description: "جلسه‌ها و حضور از مسیر کوئست‌ها.",
    href: "/coach/quests",
    gated: true
  },
  {
    title: "تقویم",
    description: "نمای روزانه و برنامه‌های ثبت‌شده.",
    href: "/coach/calendar",
    gated: true
  },
  {
    title: "احراز هویت",
    description: "وضعیت مدارک و تایید حساب مربی.",
    href: "/coach/verification"
  },
  {
    title: "پروفایل مربی",
    description: "تصویر، نام نمایشی و تنظیمات نمایش.",
    href: "/coach/profile"
  }
];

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

const severityTones: Record<
  CoachRenewalAlert["severity"],
  "accent" | "warning" | "danger"
> = {
  danger: "danger",
  warning: "warning",
  info: "accent"
};

export default function CoachOperationsPage() {
  return (
    <CoachAppShell title="داشبورد مربی">
      <RequireRole allowedRoles={["COACH"]}>
        {({ accessToken, user }) => (
          <CoachOperationsContent accessToken={accessToken} user={user} />
        )}
      </RequireRole>
    </CoachAppShell>
  );
}

function CoachOperationsContent({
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
          : "وضعیت داشبورد مربی دریافت نشد."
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
    <div className="flex flex-col gap-4">
      {isLoading ? (
        <div className="grid gap-3">
          <LoadingSkeleton className="h-24 w-full" />
          <LoadingSkeleton className="h-32 w-full" />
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
        <OperationsHome
          renewalAlerts={renewalAlerts}
          status={status}
          user={user}
        />
      ) : null}
    </div>
  );
}

function OperationsHome({
  renewalAlerts,
  status,
  user
}: {
  renewalAlerts: CoachRenewalAlert[];
  status: CoachVerificationStatusResponse;
  user: SafeUser;
}) {
  const isApproved = status.verification.status === "APPROVED";
  const displayName =
    status.coachProfile.publicName ||
    user.displayName ||
    "مربی";

  return (
    <>
      <header className="grid gap-4 pb-1 pt-1.5" dir="rtl">
        <div className="flex items-center justify-between gap-3">
          <Link
            aria-label="پروفایل مربی"
            className="relative block rounded-full outline-none focus-visible:ring-2 focus-visible:ring-action focus-visible:ring-offset-2"
            href="/coach/profile"
          >
            <ProfileAvatar
              avatarUrl={user.avatarUrl}
              imageAlt="تصویر پروفایل مربی"
              name={displayName}
            />
            {isApproved ? <VerifiedCheckBadge /> : null}
          </Link>
          <Link
            className="inline-flex min-h-10 items-center justify-center rounded-control border border-border bg-white px-3 text-ql-meta font-semibold text-secondary shadow-soft"
            href="/coach/dashboard"
          >
            امروز
          </Link>
        </div>
        <div className="text-right">
          <h1 className="font-heading text-xl font-bold text-foreground">
            داشبورد مربی
          </h1>
          <p className="mt-1 text-ql-body text-secondary">
            مسیرهای اصلی عملیات مربی
          </p>
        </div>
      </header>

      <Card className="border-accent/20 bg-accent/5 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-ql-card-title text-foreground">{displayName}</p>
            <p className="mt-2 text-ql-body leading-7 text-secondary">
              وضعیت حساب، ورزشکاران، جلسه‌ها و پروفایل را از اینجا مدیریت کن.
            </p>
          </div>
          <Badge tone={isApproved ? "success" : "warning"}>
            {isApproved ? "فعال" : getVerificationStatusText(status.verification.status)}
          </Badge>
        </div>
      </Card>

      <Section title="خلاصه عملیات">
        <div className="grid grid-cols-3 gap-2.5">
          <MetricCard label="رشته‌ها" value={status.selectedDisciplines.length} />
          <MetricCard label="مدارک" value={status.documents.length} />
          <MetricCard label="یادآوری" value={renewalAlerts.length} />
        </div>
      </Section>

      {!isApproved ? <VerificationBanner status={status} /> : null}

      {isApproved ? <RenewalAlertsSection alerts={renewalAlerts} /> : null}

      <Section title="فضای کاری">
        <div className="grid gap-3">
          {operationCards.map((card) => (
            <OperationLinkCard card={card} isApproved={isApproved} key={card.href} />
          ))}
        </div>
      </Section>
    </>
  );
}

function VerificationBanner({
  status
}: {
  status: CoachVerificationStatusResponse;
}) {
  return (
    <Card className="border-warning/25 bg-warning/5 p-4">
      <Badge tone="warning">احراز هویت لازم است</Badge>
      <p className="mt-3 text-ql-card-title text-foreground">
        داشبورد کامل بعد از تایید مربی فعال می‌شود.
      </p>
      <p className="mt-2 text-ql-body text-secondary">
        برای استفاده از ابزارهای عملیاتی، مدارک مربی را تکمیل کن.
      </p>
      {status.verification.reviewReason ? (
        <p className="mt-2 text-ql-body text-secondary">
          دلیل بررسی: {status.verification.reviewReason}
        </p>
      ) : null}
      <Link
        className="mt-4 inline-flex min-h-control w-full items-center justify-center rounded-control bg-action px-card text-ql-body font-semibold text-white shadow-soft"
        href="/coach/verification"
      >
        مشاهده وضعیت تایید
      </Link>
    </Card>
  );
}

function RenewalAlertsSection({ alerts }: { alerts: CoachRenewalAlert[] }) {
  const visibleAlerts = alerts.slice(0, 3);

  return (
    <Section title="یادآوری‌ها">
      {visibleAlerts.length ? (
        <div className="grid gap-3">
          {visibleAlerts.map((alert) => {
            const copy = renewalAlertCopy[alert.type];

            return (
              <Link href={`/coach/athletes/${alert.relationshipId}`} key={alert.id}>
                <Card className="p-4 transition-colors hover:border-action">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-ql-card-title text-foreground">
                        {copy.title}
                      </p>
                      <p className="mt-1 text-ql-body text-secondary">
                        {copy.description}
                      </p>
                    </div>
                    <Badge tone={severityTones[alert.severity]}>
                      {alert.severity === "danger" ? "فوری" : "پیگیری"}
                    </Badge>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      ) : (
        <Card className="p-4">
          <p className="text-ql-card-title text-foreground">مورد فوری نداری</p>
          <p className="mt-1 text-ql-body text-secondary">
            یادآوری‌های تمدید و دسترسی اینجا دیده می‌شوند.
          </p>
        </Card>
      )}
    </Section>
  );
}

function OperationLinkCard({
  card,
  isApproved
}: {
  card: OperationCard;
  isApproved: boolean;
}) {
  const isLocked = card.gated && !isApproved;
  const href = isLocked ? "/coach/verification" : card.href;

  return (
    <Link href={href}>
      <Card className="p-4 transition-colors hover:border-action">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-ql-card-title text-foreground">{card.title}</p>
            <p className="mt-1 text-ql-body text-secondary">{card.description}</p>
          </div>
          <span className="shrink-0 text-ql-meta font-semibold text-action">
            {isLocked ? "تکمیل تایید" : "ورود"}
          </span>
        </div>
      </Card>
    </Link>
  );
}

function MetricCard({ label, value }: { label: string; value: ReactNode }) {
  return (
    <Card className="min-h-[5.8rem] p-3 text-center">
      <p className="font-heading text-xl font-bold text-foreground" dir="auto">
        {typeof value === "number" ? toPersianNumber(value) : value}
      </p>
      <p className="mt-1 text-ql-meta text-secondary">{label}</p>
    </Card>
  );
}

function Section({
  children,
  title
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <section className="grid gap-2.5">
      <h2 className="px-1 text-ql-card-title text-foreground">{title}</h2>
      {children}
    </section>
  );
}

function VerifiedCheckBadge() {
  return (
    <span
      aria-label="حساب تایید شده"
      className="absolute -bottom-0.5 -left-0.5 grid size-5 place-items-center rounded-full bg-blue-600 text-white shadow-soft ring-2 ring-white"
      title="حساب تایید شده"
    >
      <svg aria-hidden="true" className="size-3" fill="none" viewBox="0 0 24 24">
        <path
          d="M20 6 9 17l-5-5"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2.2"
        />
      </svg>
    </span>
  );
}

function toPersianNumber(value: number) {
  return new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 0 }).format(value);
}

function getVerificationStatusText(status: VerificationStatus) {
  return verificationStatusLabels[status] ?? "وضعیت نامشخص";
}
