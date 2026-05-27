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
  DRAFT: "ØªÚ©Ù…ÛŒÙ„ Ù†Ø´Ø¯Ù‡",
  PENDING_REVIEW: "Ø¯Ø± Ø§Ù†ØªØ¸Ø§Ø± Ø¨Ø±Ø±Ø³ÛŒ",
  NEEDS_MORE_INFO: "Ù†ÛŒØ§Ø² Ø¨Ù‡ ØªÚ©Ù…ÛŒÙ„",
  REJECTED: "Ø±Ø¯ Ø´Ø¯Ù‡",
  SUSPENDED: "ØªØ¹Ù„ÛŒÙ‚ Ø´Ø¯Ù‡"
};

const renewalAlertCopy: Record<
  CoachRenewalAlert["type"],
  { title: string; description: string }
> = {
  ACCESS_LIMITED: {
    title: "Ø¯Ø³ØªØ±Ø³ÛŒ Ù…Ø­Ø¯ÙˆØ¯ Ø´Ø¯Ù‡",
    description: "ÛŒÚ© Ø±Ø§Ø¨Ø·Ù‡ ÙØ¹Ø§Ù„ Ù…Ø­Ø¯ÙˆØ¯ÛŒØª Ø¯Ø³ØªØ±Ø³ÛŒ Ø¯Ø§Ø±Ø¯."
  },
  ACCESS_ENDED: {
    title: "Ø¯Ø³ØªØ±Ø³ÛŒ Ù¾Ø§ÛŒØ§Ù† ÛŒØ§ÙØªÙ‡",
    description: "Ø¯Ø³ØªØ±Ø³ÛŒ ÛŒÚ© Ø±Ø§Ø¨Ø·Ù‡ ÙØ¹Ø§Ù„ Ù¾Ø§ÛŒØ§Ù† ÛŒØ§ÙØªÙ‡ Ø§Ø³Øª."
  },
  RENEWAL_REQUIRED: {
    title: "ØªÙ…Ø¯ÛŒØ¯ Ù„Ø§Ø²Ù… Ø§Ø³Øª",
    description: "ÛŒÚ© Ø±Ø§Ø¨Ø·Ù‡ ÙØ¹Ø§Ù„ Ù†ÛŒØ§Ø² Ø¨Ù‡ ØªÙ…Ø¯ÛŒØ¯ Ø¯Ø§Ø±Ø¯."
  },
  NEAR_END: {
    title: "Ù†Ø²Ø¯ÛŒÚ© Ù¾Ø§ÛŒØ§Ù† Ø¯ÙˆØ±Ù‡",
    description: "ÛŒÚ© Ø¨Ø³ØªÙ‡ ÛŒØ§ Ø¯ÙˆØ±Ù‡ Ø¨Ù‡ Ù¾Ø§ÛŒØ§Ù† Ù†Ø²Ø¯ÛŒÚ© Ø´Ø¯Ù‡ Ø§Ø³Øª."
  },
  PERIOD_ENDED: {
    title: "Ø¯ÙˆØ±Ù‡ Ù¾Ø§ÛŒØ§Ù† ÛŒØ§ÙØªÙ‡",
    description: "Ø¯ÙˆØ±Ù‡ ÙØ¹Ù„ÛŒ ÛŒÚ© Ø±Ø§Ø¨Ø·Ù‡ Ø¨Ù‡ Ù¾Ø§ÛŒØ§Ù† Ø±Ø³ÛŒØ¯Ù‡ Ø§Ø³Øª."
  },
  LOW_SESSIONS: {
    title: "Ø¬Ù„Ø³Ø§Øª Ú©Ù… Ù…Ø§Ù†Ø¯Ù‡",
    description: "Ø§Ø² Ø¨Ø³ØªÙ‡ ÙˆØ±Ø²Ø´Ú©Ø§Ø± Ø¯Ùˆ Ø¬Ù„Ø³Ù‡ ÛŒØ§ Ú©Ù…ØªØ± Ø¨Ø§Ù‚ÛŒ Ù…Ø§Ù†Ø¯Ù‡ Ø§Ø³Øª."
  }
};

const severityLabels: Record<CoachRenewalAlert["severity"], string> = {
  danger: "ÙÙˆØ±ÛŒ",
  warning: "Ù†ÛŒØ§Ø²Ù…Ù†Ø¯ ØªÙˆØ¬Ù‡",
  info: "Ø§Ø·Ù„Ø§Ø¹"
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
    action: "Ø«Ø¨Øª Ø­Ø¶ÙˆØ±",
    href: "/coach/attendance",
    status: "Ø¯Ø± Ø§Ù†ØªØ¸Ø§Ø± Ø­Ø¶ÙˆØ±",
    time: "Û°Û¸:Û³Û°",
    title: "ØªÙ…Ø±ÛŒÙ† ØªÚ©Ù†ÛŒÚ© Ø¨Ø§ Ø¢Ø±Ø§Ø¯"
  },
  {
    action: "Ù…Ø´Ø§Ù‡Ø¯Ù‡",
    href: "/coach/quests",
    status: "Ø¢Ù…Ø§Ø¯Ù‡ Ø´Ø±ÙˆØ¹",
    time: "Û±Û²:Û°Û°",
    title: "Ú©ÙˆØ¦Ø³Øª Ø§Ø³ØªÙ‚Ø§Ù…Øª Ù†Ø§Ø²Ù†ÛŒÙ†"
  },
  {
    action: "Ø¬Ø²Ø¦ÛŒØ§Øª",
    href: "/coach/calendar",
    status: "Ø²Ù…Ø§Ù†â€ŒØ¨Ù†Ø¯ÛŒ Ø´Ø¯Ù‡",
    time: "Û±Û¸:Û±Ûµ",
    title: "Ø¬Ù„Ø³Ù‡ Ù…Ø±ÙˆØ± Ø¨Ø±Ù†Ø§Ù…Ù‡ Ù‡ÙØªÚ¯ÛŒ"
  }
];

const fallbackAlerts = [
  {
    description: "Ø¨Ø±Ø§ÛŒ Ø¬Ù„Ø³Ù‡ ØµØ¨Ø­ØŒ Ø­Ø¶ÙˆØ± Ù‡Ù†ÙˆØ² Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.",
    href: "/coach/attendance",
    icon: "check" as const,
    tone: "danger" as const,
    title: "Ø­Ø¶ÙˆØ± Ø«Ø¨Øªâ€ŒÙ†Ø´Ø¯Ù‡"
  },
  {
    description: "ÛŒÚ© ØªÙ…Ø¯ÛŒØ¯ ÛŒØ§ Ù¾Ø±Ø¯Ø§Ø®Øª Ù†Ø²Ø¯ÛŒÚ© Ø¨Ù‡ Ù…ÙˆØ¹Ø¯ Ù¾ÛŒÚ¯ÛŒØ±ÛŒ Ø§Ø³Øª.",
    href: "/coach/athletes",
    icon: "clock" as const,
    tone: "warning" as const,
    title: "Ù‡Ø´Ø¯Ø§Ø± ØªÙ…Ø¯ÛŒØ¯"
  },
  {
    description: "Ø¯Ø±Ø®ÙˆØ§Ø³Øªâ€ŒÙ‡Ø§ÛŒ Ø¯Ù†Ø¨Ø§Ù„â€ŒÚ©Ø±Ø¯Ù† ÛŒØ§ Ù¾ÛŒÙˆØ³ØªÙ† Ø±Ø§ Ø¨Ø±Ø±Ø³ÛŒ Ú©Ù†.",
    href: "/coach/follow-requests",
    icon: "users" as const,
    tone: "accent" as const,
    title: "Ø¯Ø±Ø®ÙˆØ§Ø³Øªâ€ŒÙ‡Ø§ÛŒ Ø¬Ø¯ÛŒØ¯"
  },
  {
    description: "Ø¨Ø±Ø§ÛŒ Ù„ØºÙˆ Ø¬Ù„Ø³Ù‡ ÛŒØ§ Ù¾ÛŒØ§Ù… Ù…Ù‡Ù…ØŒ Ø§ÛŒÙ† Ø¨Ø®Ø´ Ù…Ø­Ù„ ÛŒØ§Ø¯Ø¢ÙˆØ±ÛŒ Ø§Ø³Øª.",
    href: "/coach/operations",
    icon: "message" as const,
    tone: "neutral" as const,
    title: "Ù¾ÛŒØ§Ù… Ù…Ù‡Ù…"
  }
];

export default function CoachDashboardPage() {
  return (
    <CoachAppShell title="Ø§Ù…Ø±ÙˆØ²">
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
          : "ÙˆØ¶Ø¹ÛŒØª ØªØ§ÛŒÛŒØ¯ Ù…Ø±Ø¨ÛŒ Ø¯Ø±ÛŒØ§ÙØª Ù†Ø´Ø¯."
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
          action={<Button onClick={() => void loadStatus()}>ØªÙ„Ø§Ø´ Ø¯ÙˆØ¨Ø§Ø±Ù‡</Button>}
          description={error}
          title="Ø®Ø·Ø§"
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
    status.coachProfile.publicName || user.displayName || "Ù…Ø±Ø¨ÛŒ";
  const nextAlert = renewalAlerts[0];
  const priorityAction = isApproved
    ? {
        description: nextAlert
          ? renewalAlertCopy[nextAlert.type].description
          : "Ø¬Ù„Ø³Ù‡ Ø¨Ø¹Ø¯ÛŒ Ø§Ù…Ø±ÙˆØ² Ø±Ø§ Ù…Ø±ÙˆØ± Ú©Ù† Ùˆ Ø­Ø¶ÙˆØ± Ø±Ø§ Ø¨Ø¹Ø¯ Ø§Ø² Ù¾Ø§ÛŒØ§Ù† Ø«Ø¨Øª Ú©Ù†.",
        href: nextAlert ? `/coach/athletes/${nextAlert.relationshipId}` : "/coach/attendance",
        label: nextAlert ? "Ù¾ÛŒÚ¯ÛŒØ±ÛŒ Ù‡Ø´Ø¯Ø§Ø±" : "Ø«Ø¨Øª Ø­Ø¶ÙˆØ±",
        meta: "Ø§Ù‚Ø¯Ø§Ù… Ù¾ÛŒØ´Ù†Ù‡Ø§Ø¯ÛŒ Ø§Ù…Ø±ÙˆØ²",
        title: nextAlert ? renewalAlertCopy[nextAlert.type].title : "Ø¢Ù…Ø§Ø¯Ù‡â€ŒØ³Ø§Ø²ÛŒ Ø¬Ù„Ø³Ù‡ Ø¨Ø¹Ø¯ÛŒ"
      }
    : {
        description:
          "Ø¨Ø±Ø§ÛŒ Ø¯Ø¹ÙˆØª ÙˆØ±Ø²Ø´Ú©Ø§Ø± Ùˆ Ù…Ø¯ÛŒØ±ÛŒØª Ú©ÙˆØ¦Ø³Øªâ€ŒÙ‡Ø§ØŒ Ø§Ø­Ø±Ø§Ø² Ù‡ÙˆÛŒØª Ù…Ø±Ø¨ÛŒ Ø±Ø§ ØªÚ©Ù…ÛŒÙ„ Ú©Ù†.",
        href: "/coach/verification",
        label: "ØªÚ©Ù…ÛŒÙ„ Ø§Ø­Ø±Ø§Ø² Ù‡ÙˆÛŒØª",
        meta: getVerificationStatusText(status.verification.status),
        title: "ÙˆØ¶Ø¹ÛŒØª Ø­Ø³Ø§Ø¨ Ù…Ø±Ø¨ÛŒ"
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
        subtitle="Ù†Ú¯Ø§Ù‡ÛŒ Ø³Ø±ÛŒØ¹ Ø¨Ù‡ ÙˆØ¶Ø¹ÛŒØª Ø§Ù…Ø±ÙˆØ² Ø´Ù…Ø§"
        title={`Ø³Ù„Ø§Ù… ${displayName}`}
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
            label="Ø§Ø¹Ù„Ø§Ù†â€ŒÙ‡Ø§ØŒ Ù†Ù…Ø§ÛŒØ´ÛŒ"
          />
          <PassiveIconButton icon="calendar" label="ØªÙ‚ÙˆÛŒÙ…ØŒ Ù†Ù…Ø§ÛŒØ´ÛŒ" />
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
          ØªÙ‚ÙˆÛŒÙ…
        </Link>
      }
      title="Ø¬Ù„Ø³Ø§Øª Ø§Ù…Ø±ÙˆØ²"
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
    <DashboardSection title="Ù‡Ø´Ø¯Ø§Ø±Ù‡Ø§ÛŒ ÙÙˆØ±ÛŒ">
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
              <span>{toPersianNumber(alert.remainingSessions)} Ø¬Ù„Ø³Ù‡ Ø¨Ø§Ù‚ÛŒ Ù…Ø§Ù†Ø¯Ù‡</span>
            ) : null}
          </div>
        </div>
        <Link
          className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-control border border-border bg-surface px-3 text-ql-meta font-semibold text-foreground shadow-soft"
          href={`/coach/athletes/${alert.relationshipId}`}
        >
          Ù¾ÛŒÚ¯ÛŒØ±ÛŒ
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
    <DashboardSection title="Ø§Ù‚Ø¯Ø§Ù…â€ŒÙ‡Ø§ÛŒ Ø³Ø±ÛŒØ¹">
      <div className="grid grid-cols-2 gap-2.5">
        <QuickActionLink
          disabled={!isApproved}
          href={isApproved ? "/coach/quests/new" : undefined}
          icon="plus"
          label={isApproved ? "Ø´Ø±ÙˆØ¹" : "Ù‚ÙÙ„"}
          title="Ø³Ø§Ø®Øª Ú©ÙˆØ¦Ø³Øª"
        />
        <button
          className="rounded-card border border-border bg-surface p-3.5 text-right shadow-surface transition-colors hover:border-action disabled:cursor-not-allowed disabled:opacity-70"
          onClick={onInviteAction}
          type="button"
        >
          <QuickActionContent
            icon="users"
            label={isApproved ? "Ø¯Ø¹ÙˆØª" : "Ù†ÛŒØ§Ø²Ù…Ù†Ø¯ Ø§Ø­Ø±Ø§Ø² Ù‡ÙˆÛŒØª"}
            title="Ø¯Ø¹ÙˆØª ÙˆØ±Ø²Ø´Ú©Ø§Ø±"
          />
        </button>
        <QuickActionLink
          disabled={!isApproved}
          href={isApproved ? "/coach/calendar" : undefined}
          icon="calendar"
          label={isApproved ? "Ù†Ù…Ø§ÛŒ Ø±ÙˆØ²" : "Ù‚ÙÙ„"}
          title="Ù…Ø´Ø§Ù‡Ø¯Ù‡ ØªÙ‚ÙˆÛŒÙ…"
        />
        <QuickActionLink
          href="/coach/operations"
          icon="file"
          label="ÙˆØ±ÙˆØ¯"
          title="Ø¯Ø§Ø´Ø¨ÙˆØ±Ø¯ Ø¹Ù…Ù„ÛŒØ§Øª"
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
        Ø§Ø­Ø±Ø§Ø² Ù‡ÙˆÛŒØª Ù…Ø±Ø¨ÛŒ Ù„Ø§Ø²Ù… Ø§Ø³Øª
      </p>
      <p className="mt-2 text-ql-body leading-6 text-secondary">
        Ø¨Ø±Ø§ÛŒ Ø§Ø³ØªÙØ§Ø¯Ù‡ Ø§Ø² Ø§Ù…Ú©Ø§Ù†Ø§Øª Ø¹Ù…Ù„ÛŒØ§ØªÛŒØŒ Ù…Ø¯Ø§Ø±Ú© Ù…Ø±Ø¨ÛŒ Ø¨Ø§ÛŒØ¯ ØªØ§ÛŒÛŒØ¯ Ø´ÙˆØ¯.
      </p>
      {status.verification.reviewReason ? (
        <p className="mt-3 text-ql-body leading-6 text-secondary">
          Ø¯Ù„ÛŒÙ„ Ø¨Ø±Ø±Ø³ÛŒ: {status.verification.reviewReason}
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
      description="Ø¨Ø±Ø§ÛŒ Ø¯Ø¹ÙˆØª ÙˆØ±Ø²Ø´Ú©Ø§Ø± Ùˆ Ø§Ø³ØªÙØ§Ø¯Ù‡ Ø§Ø² Ø§Ù…Ú©Ø§Ù†Ø§Øª Ø¹Ù…Ù„ÛŒØ§ØªÛŒØŒ Ø§Ø¨ØªØ¯Ø§ Ù…Ø¯Ø§Ø±Ú© Ùˆ Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ù…Ø±Ø¨ÛŒ Ø±Ø§ ØªÚ©Ù…ÛŒÙ„ Ú©Ù†."
      footer={
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={onClose}>
            Ø¨Ø¹Ø¯Ø§
          </Button>
          <Button onClick={onConfirm}>Ø§Ø­Ø±Ø§Ø² Ù‡ÙˆÛŒØª</Button>
        </div>
      }
      open={open}
      title="Ø§Ø­Ø±Ø§Ø² Ù‡ÙˆÛŒØª Ù…Ø±Ø¨ÛŒ Ù„Ø§Ø²Ù… Ø§Ø³Øª"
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
  return verificationStatusLabels[status] ?? "ÙˆØ¶Ø¹ÛŒØª Ù†Ø§Ù…Ø´Ø®Øµ";
}

