"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { RequireRole } from "../../../components/auth";
import { AuthShell } from "../../../components/shells";
import {
  Badge,
  Button,
  Card,
  ErrorState,
  LoadingSkeleton,
  PageHeader
} from "../../../components/ui";
import {
  getCoachVerificationStatus,
  type CoachVerificationStatusResponse
} from "../../../lib/auth-client";

type VerificationActionStatus = Extract<
  CoachVerificationStatusResponse["verification"]["status"],
  "DRAFT" | "NEEDS_MORE_INFO" | "REJECTED" | "PENDING_REVIEW"
>;

type DashboardCard = {
  title: string;
  description: string;
  href?: string;
};

const statusLabels: Record<
  CoachVerificationStatusResponse["verification"]["status"],
  string
> = {
  DRAFT: "پیش‌نویس",
  PENDING_REVIEW: "در انتظار بررسی",
  NEEDS_MORE_INFO: "نیاز به اطلاعات بیشتر",
  APPROVED: "تایید شده",
  REJECTED: "رد شده",
  SUSPENDED: "تعلیق شده"
};

const statusTones: Record<
  CoachVerificationStatusResponse["verification"]["status"],
  "neutral" | "success" | "warning" | "danger"
> = {
  DRAFT: "neutral",
  PENDING_REVIEW: "warning",
  NEEDS_MORE_INFO: "warning",
  APPROVED: "success",
  REJECTED: "danger",
  SUSPENDED: "danger"
};

const pendingCopy: Record<
  VerificationActionStatus,
  { title: string; description: string }
> = {
  DRAFT: {
    title: "تایید مربی را کامل کن",
    description: "برای ورود به مرکز مربی، ابتدا اطلاعات تایید مربی را ارسال کن."
  },
  NEEDS_MORE_INFO: {
    title: "اطلاعات بیشتری لازم است",
    description: "دلیل بررسی را در صفحه تایید مربی ببین، اطلاعات را اصلاح کن و دوباره ارسال کن."
  },
  REJECTED: {
    title: "درخواست تایید رد شده است",
    description: "می‌توانی اطلاعات را اصلاح کنی و دوباره برای بررسی بفرستی."
  },
  PENDING_REVIEW: {
    title: "در انتظار بررسی",
    description: "درخواست تایید مربی ثبت شده و هنوز در حال بررسی است."
  }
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
    description: "مدیریت فهرست ورزشکاران، اطلاعات پایه و وضعیت ارتباط از این بخش شروع می‌شود.",
    href: "/coach/athletes"
  },
  {
    title: "جلسات",
    description: "ساخت، زمان‌بندی و مرور جلسه‌های تمرینی بعدا از اینجا انجام می‌شود."
  },
  {
    title: "حضور و غیاب",
    description: "ثبت حضور، غیبت و پیگیری جلسه‌ها در مرحله بعد فعال می‌شود."
  },
  {
    title: "پیام‌ها",
    description: "ارتباط ساده با ورزشکاران و اعلان‌های کاری بعدا اینجا قرار می‌گیرد."
  }
];

export default function CoachDashboardPage() {
  return (
    <AuthShell className="max-w-3xl">
      <RequireRole allowedRoles={["COACH"]}>
        {({ accessToken }) => (
          <CoachDashboardContent accessToken={accessToken} />
        )}
      </RequireRole>
    </AuthShell>
  );
}

function CoachDashboardContent({ accessToken }: { accessToken: string }) {
  const [status, setStatus] = useState<CoachVerificationStatusResponse | null>(
    null
  );
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  async function loadStatus() {
    setIsLoading(true);
    setError("");

    try {
      setStatus(await getCoachVerificationStatus(accessToken));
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
    <div className="flex flex-1 flex-col gap-section py-4" dir="rtl">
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

      {!isLoading && status ? <DashboardState status={status} /> : null}
    </div>
  );
}

function DashboardState({
  status
}: {
  status: CoachVerificationStatusResponse;
}) {
  if (status.verification.status === "APPROVED") {
    return <ApprovedCoachHome status={status} />;
  }

  if (status.verification.status === "SUSPENDED") {
    return <SuspendedState status={status} />;
  }

  return <VerificationRequiredState status={status} />;
}

function ApprovedCoachHome({
  status
}: {
  status: CoachVerificationStatusResponse;
}) {
  return (
    <>
      <PageHeader
        kicker="مرکز مربی"
        title="مرکز مربی"
        description="مدیریت ورزشکاران، جلسات و وضعیت کاری از اینجا شروع می‌شود."
        action={<StatusBadge status={status} />}
      />

      <LinkButton href="/coach/verification">
        مشاهده وضعیت تایید مربی
      </LinkButton>

      <DashboardSection title="اقدام‌های سریع">
        <div className="grid gap-3 sm:grid-cols-2">
          {quickActions.map((title) => (
            <button
              className="min-h-20 rounded-card border border-border bg-surface-soft p-card text-right opacity-75"
              disabled
              key={title}
              type="button"
            >
              <span className="block text-ql-card-title text-foreground">
                {title}
              </span>
              <span className="mt-2 inline-flex rounded-badge border border-border bg-surface px-2 text-ql-badge text-secondary">
                به‌زودی
              </span>
            </button>
          ))}
        </div>
      </DashboardSection>

      <DashboardSection title="نمای امروز">
        <div className="grid gap-3 sm:grid-cols-2">
          {todayOverview.map((title) => (
            <Card key={title}>
              <p className="text-ql-card-title text-foreground">{title}</p>
              <p className="mt-2 text-ql-body text-secondary">
                بعدا فعال می‌شود.
              </p>
            </Card>
          ))}
        </div>
      </DashboardSection>

      <DashboardSection title="فضای کاری">
        <div className="grid gap-3 sm:grid-cols-2">
          {workspaceCards.map((card) =>
            card.href ? (
              <Link href={card.href} key={card.title}>
                <Card className="transition-colors hover:border-action">
                  <WorkspaceCardContent card={card} />
                </Card>
              </Link>
            ) : (
              <Card className="opacity-80" key={card.title}>
                <WorkspaceCardContent card={card} />
              </Card>
            )
          )}
        </div>
      </DashboardSection>

      <Card className="border-accent/20 bg-accent/10">
        <p className="text-ql-body text-secondary">
          بعد از ساخت ماژول ورزشکاران و جلسات، این صفحه به مرکز عملیاتی مربی تبدیل می‌شود.
        </p>
      </Card>
    </>
  );
}

function VerificationRequiredState({
  status
}: {
  status: CoachVerificationStatusResponse;
}) {
  const copy = pendingCopy[status.verification.status as VerificationActionStatus];

  return (
    <>
      <PageHeader
        kicker="مرکز مربی"
        title="دسترسی مرکز مربی"
        description="ورود به مرکز مربی بعد از تکمیل تایید مربی فعال می‌شود."
        action={<StatusBadge status={status} />}
      />
      <Card className="border-warning/30 bg-warning/10">
        <p className="text-ql-card-title text-foreground">{copy.title}</p>
        <p className="mt-2 text-ql-body text-secondary">{copy.description}</p>
        {status.verification.reviewReason ? (
          <p className="mt-3 text-ql-body text-secondary">
            دلیل بررسی: {status.verification.reviewReason}
          </p>
        ) : null}
        <div className="mt-4">
          <LinkButton href="/coach/verification">
            رفتن به تایید مربی
          </LinkButton>
        </div>
      </Card>
    </>
  );
}

function SuspendedState({
  status
}: {
  status: CoachVerificationStatusResponse;
}) {
  return (
    <>
      <PageHeader
        kicker="مرکز مربی"
        title="دسترسی مسدود است"
        description="حساب مربی فعلا تعلیق شده و محتوای مرکز مربی نمایش داده نمی‌شود."
        action={<StatusBadge status={status} />}
      />
      <Card className="border-danger/30 bg-danger/10">
        <p className="text-ql-card-title text-foreground">حساب مربی تعلیق شده است</p>
        <p className="mt-2 text-ql-body text-secondary">
          برای پیگیری، از مسیرهای رسمی QuestLine با پشتیبانی هماهنگ شو.
        </p>
        {status.verification.reviewReason ? (
          <p className="mt-3 text-ql-body text-secondary">
            دلیل بررسی: {status.verification.reviewReason}
          </p>
        ) : null}
      </Card>
    </>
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

function WorkspaceCardContent({ card }: { card: DashboardCard }) {
  return (
    <>
      <p className="text-ql-card-title text-foreground">{card.title}</p>
      <p className="mt-2 text-ql-body text-secondary">{card.description}</p>
      {card.href ? (
        <p className="mt-3 text-ql-body font-medium text-action">ورود</p>
      ) : (
        <p className="mt-3 text-ql-body text-muted">در مرحله بعد فعال می‌شود.</p>
      )}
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
