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

      {!isLoading && status ? <DashboardHome status={status} /> : null}
    </div>
  );
}

function DashboardHome({
  status
}: {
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

