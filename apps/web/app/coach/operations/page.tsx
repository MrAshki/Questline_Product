"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { RequireRole } from "../../../components/auth";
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
  type CoachVerificationStatusResponse
} from "../../../lib/auth-client";

type VerificationStatus =
  CoachVerificationStatusResponse["verification"]["status"];

type Tone = "accent" | "success" | "warning" | "danger" | "neutral";

type VisualIconName =
  | "activity"
  | "alert"
  | "calendar"
  | "check"
  | "clock"
  | "file"
  | "flag"
  | "receipt"
  | "users";

type QuickOperationLink = {
  description: string;
  gated?: boolean;
  href: string;
  icon: VisualIconName;
  title: string;
};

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
  warning: "پیگیری",
  info: "اطلاع"
};

const severityTones: Record<CoachRenewalAlert["severity"], Tone> = {
  danger: "danger",
  warning: "warning",
  info: "accent"
};

const renewalNeededTypes: CoachRenewalAlert["type"][] = [
  "RENEWAL_REQUIRED",
  "NEAR_END",
  "LOW_SESSIONS"
];

const overdueTypes: CoachRenewalAlert["type"][] = [
  "ACCESS_ENDED",
  "PERIOD_ENDED"
];

const athleteStatusRows = [
  {
    description: "رابطه‌های آماده برنامه‌ریزی",
    label: "فعال",
    tone: "success" as const,
    value: 3
  },
  {
    description: "نیازمند تکمیل شروع همکاری",
    label: "در انتظار راه‌اندازی",
    tone: "warning" as const,
    value: 1
  },
  {
    description: "نیازمند تمدید یا پیگیری پرداخت",
    label: "ریسک تمدید",
    tone: "danger" as const,
    value: null
  },
  {
    description: "فعلا خارج از چرخه تمرین",
    label: "غیرفعال یا مکث‌شده",
    tone: "neutral" as const,
    value: 0
  }
];

const attendanceTrendRows = [
  {
    detail: "۳ از ۴ حضور ثبت شده",
    label: "امروز",
    progress: 75,
    tone: "warning" as const,
    value: "۷۵٪"
  },
  {
    detail: "۱۶ از ۱۹ حضور ثبت شده",
    label: "این هفته",
    progress: 84,
    tone: "accent" as const,
    value: "۸۴٪"
  },
  {
    detail: "۲۳ از ۲۵ حضور ثبت شده",
    label: "هفته قبل",
    progress: 92,
    tone: "success" as const,
    value: "۹۲٪"
  }
];

const quickOperationLinks: QuickOperationLink[] = [
  {
    description: "اقدام‌های فوری روزانه",
    href: "/coach/dashboard",
    icon: "clock",
    title: "امروز"
  },
  {
    description: "رابطه‌ها، بسته‌ها و وضعیت ورزشکاران",
    gated: true,
    href: "/coach/athletes",
    icon: "users",
    title: "ورزشکاران"
  },
  {
    description: "مدیریت کوئست‌ها و ظرفیت جلسه‌ها",
    gated: true,
    href: "/coach/quests",
    icon: "flag",
    title: "کوئست‌ها"
  },
  {
    description: "برنامه هفتگی و زمان‌بندی",
    gated: true,
    href: "/coach/calendar",
    icon: "calendar",
    title: "تقویم"
  },
  {
    description: "ثبت و تکمیل حضور جلسه‌ها",
    gated: true,
    href: "/coach/attendance",
    icon: "check",
    title: "حضور"
  }
];

export default function CoachOperationsPage() {
  return (
    <CoachAppShell title="داشبورد عملیات">
      <RequireRole allowedRoles={["COACH"]}>
        {({ accessToken }) => (
          <CoachOperationsContent accessToken={accessToken} />
        )}
      </RequireRole>
    </CoachAppShell>
  );
}

function CoachOperationsContent({ accessToken }: { accessToken: string }) {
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
          : "وضعیت داشبورد عملیات دریافت نشد."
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
    <div className="flex flex-col gap-4 pb-4" dir="rtl">
      {isLoading ? (
        <div className="grid gap-3">
          <LoadingSkeleton className="h-24 w-full" />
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
        <OperationsHome renewalAlerts={renewalAlerts} status={status} />
      ) : null}
    </div>
  );
}

function OperationsHome({
  renewalAlerts,
  status
}: {
  renewalAlerts: CoachRenewalAlert[];
  status: CoachVerificationStatusResponse;
}) {
  const isApproved = status.verification.status === "APPROVED";
  const renewalNeededCount = countRenewalAlerts(
    renewalAlerts,
    renewalNeededTypes
  );
  const overdueCount = countRenewalAlerts(renewalAlerts, overdueTypes);

  return (
    <>
      <OperationsHeader
        isApproved={isApproved}
        statusText={getVerificationStatusText(status.verification.status)}
      />

      <KpiSection
        isApproved={isApproved}
        overdueCount={overdueCount}
        renewalAlertsCount={renewalAlerts.length}
        renewalNeededCount={renewalNeededCount}
      />

      <AthleteStatusSection renewalRiskCount={renewalAlerts.length} />

      <PaymentsRenewalsSection
        overdueCount={overdueCount}
        renewalNeededCount={renewalNeededCount}
      />

      <AttendanceTrendSection />

      <OperationalAlertsSection
        isApproved={isApproved}
        renewalAlerts={renewalAlerts}
        status={status}
      />

      <QuickOperationalLinks isApproved={isApproved} />
    </>
  );
}

function OperationsHeader({
  isApproved,
  statusText
}: {
  isApproved: boolean;
  statusText: string;
}) {
  return (
    <header className="grid gap-3 pb-1 pt-1.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 text-right">
          <h1 className="font-heading text-xl font-bold text-foreground">
            داشبورد عملیات
          </h1>
          <p className="mt-1 text-ql-body leading-6 text-secondary">
            نمای کلی ورزشکاران، جلسه‌ها، حضور و تمدیدها برای مدیریت روزمره کسب‌وکار مربی.
          </p>
        </div>
        <Link
          className="shrink-0 rounded-control border border-border bg-surface px-3 py-2 text-ql-meta font-semibold text-secondary shadow-soft"
          href="/coach/dashboard"
        >
          امروز
        </Link>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={isApproved ? "success" : "warning"}>
          {isApproved ? "عملیات فعال" : statusText}
        </Badge>
        <span className="text-ql-meta text-muted">
          داده‌های مالی در سطح ساده MVP نمایش داده می‌شوند.
        </span>
      </div>
    </header>
  );
}

function KpiSection({
  isApproved,
  overdueCount,
  renewalAlertsCount,
  renewalNeededCount
}: {
  isApproved: boolean;
  overdueCount: number;
  renewalAlertsCount: number;
  renewalNeededCount: number;
}) {
  const kpis = [
    {
      description: "رابطه‌های آماده تمرین",
      icon: "users" as const,
      label: "ورزشکار فعال",
      tone: "accent" as const,
      value: "۳"
    },
    {
      description: "امروز / این هفته",
      icon: "calendar" as const,
      label: "جلسه‌ها",
      tone: "success" as const,
      value: "۲ / ۷"
    },
    {
      description: "برآورد تکمیل هفتگی",
      icon: "check" as const,
      label: "تکمیل حضور",
      tone: "warning" as const,
      value: "۸۴٪"
    },
    {
      description: overdueCount ? "دارای مورد فوری" : "نیازمند پیگیری",
      icon: "receipt" as const,
      label: "تمدید / پرداخت",
      tone: renewalAlertsCount ? "danger" as const : "neutral" as const,
      value: toPersianNumber(renewalAlertsCount)
    },
    {
      description: "ظرفیت قابل مدیریت",
      icon: "flag" as const,
      label: "کوئست فعال",
      tone: "neutral" as const,
      value: "۲"
    },
    {
      description: isApproved ? "آماده استفاده" : "در انتظار تایید",
      icon: "file" as const,
      label: "وضعیت حساب",
      tone: isApproved ? "success" as const : "warning" as const,
      value: isApproved ? "فعال" : toPersianNumber(renewalNeededCount)
    }
  ];

  return (
    <Section title="شاخص‌های عملیاتی">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {kpis.map((kpi) => (
          <KpiCard item={kpi} key={kpi.label} />
        ))}
      </div>
    </Section>
  );
}

function KpiCard({
  item
}: {
  item: {
    description: string;
    icon: VisualIconName;
    label: string;
    tone: Tone;
    value: ReactNode;
  };
}) {
  return (
    <Card className="p-3.5">
      <div className="flex items-start gap-3">
        <span
          className={`grid size-9 shrink-0 place-items-center rounded-control ${toneIconClass(item.tone)}`}
        >
          <VisualIcon className="size-4" name={item.icon} />
        </span>
        <div className="min-w-0 text-right">
          <p className="text-ql-meta text-secondary">{item.label}</p>
          <p className="mt-1 font-heading text-xl font-bold text-foreground" dir="auto">
            {item.value}
          </p>
          <p className="mt-1 text-ql-meta leading-5 text-muted">
            {item.description}
          </p>
        </div>
      </div>
    </Card>
  );
}

function AthleteStatusSection({
  renewalRiskCount
}: {
  renewalRiskCount: number;
}) {
  return (
    <Section title="وضعیت ورزشکاران">
      <Card className="p-0">
        <div className="divide-y divide-border/70">
          {athleteStatusRows.map((row) => (
            <StatusRow
              description={row.description}
              key={row.label}
              label={row.label}
              tone={row.tone}
              value={row.value === null ? renewalRiskCount : row.value}
            />
          ))}
        </div>
      </Card>
    </Section>
  );
}

function PaymentsRenewalsSection({
  overdueCount,
  renewalNeededCount
}: {
  overdueCount: number;
  renewalNeededCount: number;
}) {
  const items = [
    {
      description: "پرداخت ساده بسته یا کوئست",
      href: "/coach/quests",
      label: "پرداخت در انتظار",
      tone: "warning" as const,
      value: 1
    },
    {
      description: "دوره یا دسترسی پایان یافته",
      href: "/coach/athletes",
      label: "معوق",
      tone: overdueCount ? "danger" as const : "neutral" as const,
      value: overdueCount
    },
    {
      description: "تمدید دوره یا جلسات کم",
      href: "/coach/athletes",
      label: "نیازمند تمدید",
      tone: renewalNeededCount ? "warning" as const : "neutral" as const,
      value: renewalNeededCount
    }
  ];

  return (
    <Section title="پرداخت و تمدید">
      <div className="grid gap-2.5 sm:grid-cols-3">
        {items.map((item) => (
          <Link href={item.href} key={item.label}>
            <Card className={`${toneCardClass(item.tone)} p-3.5 transition-colors hover:border-action`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 text-right">
                  <p className="text-ql-card-title text-foreground">{item.label}</p>
                  <p className="mt-1 text-ql-meta leading-5 text-secondary">
                    {item.description}
                  </p>
                </div>
                <span className="font-heading text-xl font-bold text-foreground">
                  {toPersianNumber(item.value)}
                </span>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </Section>
  );
}

function AttendanceTrendSection() {
  return (
    <Section title="روند حضور و جلسه‌ها">
      <Card className="p-4">
        <div className="grid gap-3">
          {attendanceTrendRows.map((row) => (
            <div className="grid gap-2" key={row.label}>
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 text-right">
                  <p className="text-ql-card-title text-foreground">{row.label}</p>
                  <p className="mt-1 text-ql-meta text-secondary">{row.detail}</p>
                </div>
                <span className="font-heading text-lg font-bold text-foreground">
                  {row.value}
                </span>
              </div>
              <div className="overflow-hidden rounded-full bg-surface-soft">
                <div
                  className={`h-2 rounded-full ${toneBarClass(row.tone)}`}
                  style={{ width: `${row.progress}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </Section>
  );
}

function OperationalAlertsSection({
  isApproved,
  renewalAlerts,
  status
}: {
  isApproved: boolean;
  renewalAlerts: CoachRenewalAlert[];
  status: CoachVerificationStatusResponse;
}) {
  const topRenewalAlert = renewalAlerts[0];
  const topRenewalCopy = topRenewalAlert
    ? renewalAlertCopy[topRenewalAlert.type]
    : null;
  const alerts = [
    {
      badge: topRenewalAlert
        ? severityLabels[topRenewalAlert.severity]
        : toPersianNumber(renewalAlerts.length),
      description: topRenewalCopy
        ? topRenewalCopy.description
        : "مورد فوری تمدید یا پرداخت ثبت نشده است.",
      href: topRenewalAlert
        ? `/coach/athletes/${topRenewalAlert.relationshipId}`
        : "/coach/athletes",
      icon: "receipt" as const,
      title: topRenewalCopy ? topRenewalCopy.title : "تمدید و پرداخت",
      tone: topRenewalAlert ? severityTones[topRenewalAlert.severity] : "neutral" as const
    },
    {
      badge: "پیگیری",
      description: "جلسه‌های تمام‌شده را برای تکمیل حضور مرور کن.",
      href: "/coach/attendance",
      icon: "check" as const,
      title: "حضور ثبت‌نشده",
      tone: "warning" as const
    },
    {
      badge: "ظرفیت",
      description: "ظرفیت کوئست‌ها و جلسه‌های هفته را قبل از پرشدن بررسی کن.",
      href: "/coach/quests",
      icon: "flag" as const,
      title: "ظرفیت کوئست و جلسه",
      tone: "accent" as const
    }
  ];

  return (
    <Section title="هشدارهای عملیاتی">
      <div className="grid gap-2.5">
        {!isApproved ? (
          <OperationalAlertItem
            item={{
              badge: getVerificationStatusText(status.verification.status),
              description: status.verification.reviewReason
                ? `دلیل بررسی: ${status.verification.reviewReason}`
                : "برای فعال شدن کامل مسیرهای عملیاتی، تایید مربی را تکمیل کن.",
              href: "/coach/verification",
              icon: "alert",
              title: "مسئله تایید حساب",
              tone: "warning"
            }}
          />
        ) : null}
        {alerts.map((alert) => (
          <OperationalAlertItem item={alert} key={alert.title} />
        ))}
      </div>
    </Section>
  );
}

function OperationalAlertItem({
  item
}: {
  item: {
    badge: string;
    description: string;
    href: string;
    icon: VisualIconName;
    title: string;
    tone: Tone;
  };
}) {
  return (
    <Link href={item.href}>
      <Card className={`${toneCardClass(item.tone)} p-3.5 transition-colors hover:border-action`}>
        <div className="flex items-start gap-3">
          <span
            className={`grid size-10 shrink-0 place-items-center rounded-control ${toneIconClass(item.tone)}`}
          >
            <VisualIcon className="size-4" name={item.icon} />
          </span>
          <div className="min-w-0 flex-1 text-right">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-ql-card-title text-foreground">{item.title}</p>
              <Badge tone={item.tone}>{item.badge}</Badge>
            </div>
            <p className="mt-1 text-ql-body leading-6 text-secondary">
              {item.description}
            </p>
          </div>
        </div>
      </Card>
    </Link>
  );
}

function QuickOperationalLinks({ isApproved }: { isApproved: boolean }) {
  return (
    <Section title="لینک‌های عملیاتی">
      <div className="grid grid-cols-2 gap-2.5">
        {quickOperationLinks.map((item) => (
          <QuickLinkCard isApproved={isApproved} item={item} key={item.href} />
        ))}
      </div>
    </Section>
  );
}

function QuickLinkCard({
  isApproved,
  item
}: {
  isApproved: boolean;
  item: QuickOperationLink;
}) {
  const isLocked = item.gated && !isApproved;
  const href = isLocked ? "/coach/verification" : item.href;

  return (
    <Link href={href}>
      <Card className="p-3.5 transition-colors hover:border-action">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-control bg-surface-soft text-action">
            <VisualIcon className="size-4" name={item.icon} />
          </span>
          <div className="min-w-0 text-right">
            <p className="text-ql-card-title text-foreground">{item.title}</p>
            <p className="mt-1 text-ql-meta leading-5 text-secondary">
              {isLocked ? "ابتدا تایید مربی را تکمیل کن." : item.description}
            </p>
          </div>
        </div>
      </Card>
    </Link>
  );
}

function StatusRow({
  description,
  label,
  tone,
  value
}: {
  description: string;
  label: string;
  tone: Tone;
  value: number;
}) {
  return (
    <div className="flex items-start justify-between gap-3 p-3.5">
      <div className="min-w-0 text-right">
        <p className="text-ql-card-title text-foreground">{label}</p>
        <p className="mt-1 text-ql-meta leading-5 text-secondary">
          {description}
        </p>
      </div>
      <span
        className={`shrink-0 rounded-control px-3 py-1.5 font-heading text-lg font-bold ${tonePillClass(tone)}`}
      >
        {toPersianNumber(value)}
      </span>
    </div>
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

function countRenewalAlerts(
  alerts: CoachRenewalAlert[],
  types: CoachRenewalAlert["type"][]
) {
  return alerts.filter((alert) => types.includes(alert.type)).length;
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

function tonePillClass(tone: Tone) {
  const classes: Record<Tone, string> = {
    accent: "bg-accent/10 text-accent",
    danger: "bg-danger/10 text-danger",
    neutral: "bg-surface-soft text-secondary",
    success: "bg-success/10 text-success",
    warning: "bg-warning/10 text-warning"
  };

  return classes[tone];
}

function toneBarClass(tone: Tone) {
  const classes: Record<Tone, string> = {
    accent: "bg-accent",
    danger: "bg-danger",
    neutral: "bg-muted",
    success: "bg-success",
    warning: "bg-warning"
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
    activity:
      "M22 12h-4l-3 7L9 5l-3 7H2",
    alert:
      "M12 9v4M12 17h.01M10.3 3.9 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z",
    calendar:
      "M8 2v4M16 2v4M4 9h16M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z",
    check: "M20 6 9 17l-5-5",
    clock: "M12 6v6l4 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
    file: "M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7l-5-5ZM14 2v5h5M8 13h8M8 17h5",
    flag:
      "M5 22V4M5 4h12l-1.5 4L17 12H5",
    receipt:
      "M6 2h12v20l-3-2-3 2-3-2-3 2V2ZM9 7h6M9 11h6M9 15h4",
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
