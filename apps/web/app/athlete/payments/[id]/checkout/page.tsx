"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { RequireRole } from "../../../../../components/auth";
import { AthleteAppShell } from "../../../../../components/shells";
import {
  Badge,
  Button,
  Card,
  ErrorState,
  LoadingSkeleton,
  PageHeader
} from "../../../../../components/ui";
import {
  applyPlaceholderResult,
  getPayment,
  type Payment,
  type PaymentStatus
} from "../../../../../lib/auth-client";

const statusTones: Record<
  PaymentStatus,
  "neutral" | "success" | "warning" | "danger" | "accent"
> = {
  PENDING: "warning",
  PAID: "success",
  FAILED: "danger",
  OVERDUE: "danger",
  CANCELLED: "neutral",
  REFUNDED: "neutral"
};

const statusLabels: Record<PaymentStatus, string> = {
  PENDING: "در انتظار پرداخت",
  PAID: "پرداخت شده",
  FAILED: "ناموفق",
  OVERDUE: "سررسید گذشته",
  CANCELLED: "لغو شده",
  REFUNDED: "بازگشت وجه"
};

export default function AthletePaymentCheckoutPage() {
  return (
    <AthleteAppShell title="پرداخت کوئست">
      <RequireRole allowedRoles={["ATHLETE"]}>
        {({ accessToken }) => <CheckoutContent accessToken={accessToken} />}
      </RequireRole>
    </AthleteAppShell>
  );
}

function CheckoutContent({ accessToken }: { accessToken: string }) {
  const params = useParams<{ id: string }>();
  const paymentId = params.id;
  const router = useRouter();
  const [payment, setPayment] = useState<Payment | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [isWorking, setIsWorking] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionDone, setActionDone] = useState(false);

  async function loadPayment() {
    setIsLoading(true);
    setLoadError("");
    try {
      setPayment(await getPayment(accessToken, paymentId));
    } catch (err) {
      setLoadError(
        err instanceof Error && err.message.includes("not found")
          ? "این پرداخت یافت نشد یا دسترسی به آن مجاز نیست."
          : "بارگذاری اطلاعات پرداخت ناموفق بود. دوباره تلاش کن."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadPayment();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, paymentId]);

  async function handleResult(result: "SUCCESS" | "FAILED") {
    if (!payment) return;
    setIsWorking(true);
    setActionError("");
    try {
      await applyPlaceholderResult(accessToken, paymentId, result);
      setActionDone(true);
      const questId = payment.coachQuestId;
      router.push(questId ? `/athlete/quests/${questId}` : "/athlete/quests");
    } catch (err) {
      setActionError(
        err instanceof Error
          ? readFriendlyCheckoutError(err.message)
          : "مشکلی پیش آمد. دوباره تلاش کن."
      );
      setIsWorking(false);
    }
  }

  const backHref = payment?.coachQuestId
    ? `/athlete/quests/${payment.coachQuestId}`
    : "/athlete/quests";

  if (isLoading) {
    return (
      <div className="grid gap-3">
        <LoadingSkeleton />
        <LoadingSkeleton className="h-44 w-full" />
        <LoadingSkeleton className="h-32 w-full" />
      </div>
    );
  }

  if (loadError) {
    return (
      <ErrorState
        action={
          <Button onClick={() => void loadPayment()}>تلاش دوباره</Button>
        }
        description={loadError}
        title="خطا"
      />
    );
  }

  if (!payment) return null;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        action={
          <Link
            className="text-ql-body font-medium text-secondary"
            href={backHref}
          >
            بازگشت
          </Link>
        }
        description="تأیید و پردازش پرداخت برای فعال‌سازی شرکت در کوئست."
        kicker="پرداخت"
        title={payment.quest?.title ?? "پرداخت کوئست"}
      />

      <PaymentSummaryCard payment={payment} />

      <CheckoutActionCard
        actionDone={actionDone}
        actionError={actionError}
        isWorking={isWorking}
        onResult={(result) => void handleResult(result)}
        payment={payment}
      />
    </div>
  );
}

function PaymentSummaryCard({ payment }: { payment: Payment }) {
  return (
    <Card className="border-priority/10 bg-priority text-white shadow-surface">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-ql-meta text-white/68">
            {payment.coach.publicName ?? payment.coach.displayName ?? "مربی"}
          </p>
          <h2 className="mt-2 font-heading text-xl font-bold text-white">
            {payment.quest?.title ?? "پرداخت کوئست"}
          </h2>
          {payment.quest?.sportDiscipline ? (
            <p className="mt-1 text-ql-body text-white/72">
              {payment.quest.sportDiscipline.nameFa}
            </p>
          ) : null}
        </div>
        <Badge tone={statusTones[payment.status]}>
          {statusLabels[payment.status]}
        </Badge>
      </div>

      <div className="mt-5 grid gap-3">
        <DarkInfoLine label="مبلغ" value={formatAmount(payment)} />
        {payment.dueAt ? (
          <DarkInfoLine label="سررسید" value={formatDate(payment.dueAt)} />
        ) : null}
        <DarkInfoLine
          label="تاریخ ایجاد"
          value={formatDate(payment.createdAt)}
        />
      </div>
    </Card>
  );
}

function CheckoutActionCard({
  actionDone,
  actionError,
  isWorking,
  onResult,
  payment
}: {
  actionDone: boolean;
  actionError: string;
  isWorking: boolean;
  onResult: (result: "SUCCESS" | "FAILED") => void;
  payment: Payment;
}) {
  if (payment.status === "PAID") {
    return (
      <Card className="border-success/20 bg-success/5">
        <p className="text-ql-card-title text-success">پرداخت تکمیل شده</p>
        <p className="mt-2 text-ql-body text-secondary">
          این پرداخت قبلاً انجام شده است. شرکت در کوئست فعال است.
        </p>
        {payment.coachQuestId ? (
          <Link
            className="mt-4 inline-block text-ql-body font-semibold text-action"
            href={`/athlete/quests/${payment.coachQuestId}`}
          >
            مشاهده کوئست
          </Link>
        ) : null}
      </Card>
    );
  }

  if (payment.status !== "PENDING" && payment.status !== "FAILED") {
    return (
      <Card className="border-border/70 bg-surface-soft opacity-80">
        <p className="text-ql-card-title text-foreground">پرداخت در دسترس نیست</p>
        <p className="mt-2 text-ql-body text-secondary">
          این پرداخت قابل پردازش نیست ({statusLabels[payment.status]}).
        </p>
      </Card>
    );
  }

  if (actionDone) {
    return (
      <Card className="border-border/70 bg-surface-soft">
        <p className="text-ql-card-title text-foreground">در حال انتقال...</p>
      </Card>
    );
  }

  return (
    <Card>
      <p className="text-ql-card-title text-foreground">شبیه‌ساز پرداخت</p>
      <p className="mt-2 text-ql-body text-secondary">
        در نسخه MVP پرداخت واقعی فعال نیست. یکی از گزینه‌های زیر را انتخاب کن
        تا نتیجه شبیه‌سازی شود.
      </p>
      {actionError ? (
        <p className="mt-3 text-ql-meta text-danger">{actionError}</p>
      ) : null}
      <div className="mt-4 grid gap-2">
        <Button
          className="w-full"
          disabled={isWorking}
          onClick={() => onResult("SUCCESS")}
        >
          {isWorking ? "در حال پردازش..." : "شبیه‌سازی پرداخت موفق"}
        </Button>
        <Button
          className="w-full"
          disabled={isWorking}
          variant="secondary"
          onClick={() => onResult("FAILED")}
        >
          شبیه‌سازی پرداخت ناموفق
        </Button>
      </div>
    </Card>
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

function formatAmount(payment: Payment) {
  return `${new Intl.NumberFormat("fa-IR").format(Number(payment.amount))} ${payment.currencyCode}`;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(
    new Date(value)
  );
}

function readFriendlyCheckoutError(message: string) {
  if (message.includes("already paid")) {
    return "این پرداخت قبلاً انجام شده است.";
  }
  if (message.includes("PENDING or FAILED")) {
    return "این پرداخت در وضعیت قابل پردازش نیست.";
  }
  if (message.includes("quest participant")) {
    return "شرکت‌کننده کوئست برای این پرداخت یافت نشد.";
  }
  if (message.includes("terms must be accepted")) {
    return "شرایط کوئست هنوز پذیرفته نشده است.";
  }
  if (message.includes("Unauthorized")) {
    return "دوباره وارد حساب شو.";
  }
  return "مشکلی پیش آمد. دوباره تلاش کن.";
}
