"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RequireRole } from "../../../components/auth";
import { CoachAppShell } from "../../../components/shells";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  LockedState,
  PageHeader
} from "../../../components/ui";
import {
  getCoachVerificationStatus,
  listCoachQuests,
  type CoachQuest,
  type CoachQuestStatus,
  type CoachQuestVisibility,
  type CoachQuestsListResponse,
  type CoachVerificationStatusResponse
} from "../../../lib/auth-client";

const statusOptions: Array<{ value: CoachQuestStatus | ""; label: string }> = [
  { value: "", label: "همه" },
  { value: "DRAFT", label: "پیش‌نویس" },
  { value: "PUBLISHED", label: "منتشر" },
  { value: "ACTIVE", label: "فعال" },
  { value: "CLOSED", label: "بسته" },
  { value: "CANCELLED", label: "لغو" }
];

const visibilityOptions: Array<{ value: CoachQuestVisibility | ""; label: string }> = [
  { value: "", label: "همه" },
  { value: "PUBLIC", label: "عمومی" },
  { value: "PRIVATE", label: "خصوصی" }
];

const statusLabels: Record<CoachQuestStatus, string> = {
  DRAFT: "پیش‌نویس",
  PUBLISHED: "منتشر شده",
  ACTIVE: "فعال",
  COMPLETED: "تکمیل‌شده",
  CLOSED: "بسته",
  CANCELLED: "لغو شده"
};

const statusTones: Record<
  CoachQuestStatus,
  "neutral" | "success" | "warning" | "danger" | "accent"
> = {
  DRAFT: "neutral",
  PUBLISHED: "accent",
  ACTIVE: "success",
  COMPLETED: "success",
  CLOSED: "neutral",
  CANCELLED: "danger"
};

export default function CoachQuestsPage() {
  return (
    <CoachAppShell title="کوئست‌ها">
      <RequireRole allowedRoles={["COACH"]}>
        {({ accessToken }) => <CoachQuestsContent accessToken={accessToken} />}
      </RequireRole>
    </CoachAppShell>
  );
}

function CoachQuestsContent({ accessToken }: { accessToken: string }) {
  const [verification, setVerification] =
    useState<CoachVerificationStatusResponse | null>(null);
  const [data, setData] = useState<CoachQuestsListResponse | null>(null);
  const [statusFilter, setStatusFilter] = useState<CoachQuestStatus | "">("");
  const [visibilityFilter, setVisibilityFilter] = useState<
    CoachQuestVisibility | ""
  >("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  async function loadPage(
    nextStatus = statusFilter,
    nextVisibility = visibilityFilter
  ) {
    setIsLoading(true);
    setError("");

    try {
      const verificationResult = await getCoachVerificationStatus(accessToken);
      setVerification(verificationResult);

      if (verificationResult.verification.status !== "APPROVED") {
        setData(null);
        return;
      }

      setData(
        await listCoachQuests(accessToken, {
          status: nextStatus,
          visibility: nextVisibility,
          limit: 20
        })
      );
    } catch (pageError) {
      setError(
        pageError instanceof Error
          ? readFriendlyError(pageError.message)
          : "فهرست کوئست‌ها دریافت نشد."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadPage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  async function handleStatusFilter(nextStatus: CoachQuestStatus | "") {
    setStatusFilter(nextStatus);
    await loadPage(nextStatus, visibilityFilter);
  }

  async function handleVisibilityFilter(nextVisibility: CoachQuestVisibility | "") {
    setVisibilityFilter(nextVisibility);
    await loadPage(statusFilter, nextVisibility);
  }

  const isApproved = verification?.verification.status === "APPROVED";

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        kicker="مرکز مربی"
        title="کوئست‌ها"
        description="ساخت و مدیریت کوئست‌های مربی برای دوره‌ها و مسیرهای تمرینی."
        action={
          <Link
            className="inline-flex min-h-9 items-center justify-center rounded-control bg-action px-3 text-ql-meta font-semibold text-white shadow-soft"
            href="/coach/quests/new"
          >
            کوئست جدید
          </Link>
        }
      />

      {isLoading ? <QuestListLoadingState /> : null}

      {!isLoading && error ? (
        <ErrorState
          action={<Button onClick={() => void loadPage()}>تلاش دوباره</Button>}
          description={error}
          title="خطا"
        />
      ) : null}

      {!isLoading && !error && verification && !isApproved ? (
        <VerificationLockedState verification={verification} />
      ) : null}

      {!isLoading && !error && isApproved ? (
        <>
          <QuestFilters
            statusFilter={statusFilter}
            visibilityFilter={visibilityFilter}
            onStatusChange={(nextStatus) => void handleStatusFilter(nextStatus)}
            onVisibilityChange={(nextVisibility) =>
              void handleVisibilityFilter(nextVisibility)
            }
          />

          {data?.items.length ? (
            <section className="grid gap-3">
              <p className="px-1 text-ql-meta text-muted">
                {toPersianNumber(data.total)} کوئست ثبت شده
              </p>
              {data.items.map((quest) => (
                <QuestCard key={quest.id} quest={quest} />
              ))}
            </section>
          ) : (
            <EmptyState
              action={
                <Link
                  className="inline-flex min-h-control w-full items-center justify-center rounded-control bg-action px-card text-ql-body font-semibold text-white"
                  href="/coach/quests/new"
                >
                  ساخت کوئست
                </Link>
              }
              description="کوئست عمومی یا کوئست خصوصی بساز و بعد شرکت‌کننده‌ها را مدیریت کن."
              title="هنوز کوئستی ساخته نشده."
            />
          )}
        </>
      ) : null}
    </div>
  );
}

function QuestFilters({
  onStatusChange,
  onVisibilityChange,
  statusFilter,
  visibilityFilter
}: {
  onStatusChange: (status: CoachQuestStatus | "") => void;
  onVisibilityChange: (visibility: CoachQuestVisibility | "") => void;
  statusFilter: CoachQuestStatus | "";
  visibilityFilter: CoachQuestVisibility | "";
}) {
  return (
    <Card className="grid gap-3">
      <label className="grid gap-2">
        <span className="text-ql-body font-medium text-foreground">وضعیت</span>
        <select
          className="min-h-control w-full rounded-control border border-border bg-surface-soft px-3 text-right text-ql-body text-foreground outline-none"
          value={statusFilter}
          onChange={(event) =>
            onStatusChange(event.target.value as CoachQuestStatus | "")
          }
        >
          {statusOptions.map((option) => (
            <option key={option.value || "all"} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-2">
        <span className="text-ql-body font-medium text-foreground">نوع</span>
        <select
          className="min-h-control w-full rounded-control border border-border bg-surface-soft px-3 text-right text-ql-body text-foreground outline-none"
          value={visibilityFilter}
          onChange={(event) =>
            onVisibilityChange(event.target.value as CoachQuestVisibility | "")
          }
        >
          {visibilityOptions.map((option) => (
            <option key={option.value || "all"} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    </Card>
  );
}

function QuestCard({ quest }: { quest: CoachQuest }) {
  return (
    <Link href={`/coach/quests/${quest.id}`}>
      <Card className="transition-colors hover:border-action">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-ql-card-title text-foreground">{quest.title}</p>
            <p className="mt-1 text-ql-body text-secondary">
              {quest.sportDiscipline.nameFa}
            </p>
          </div>
          <Badge tone={statusTones[quest.status]}>
            {statusLabels[quest.status]}
          </Badge>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <Badge tone={quest.visibility === "PUBLIC" ? "accent" : "neutral"}>
            {readVisibilityLabel(quest.visibility)}
          </Badge>
          <Badge tone="neutral">
            ظرفیت: {quest.capacity === null ? "نامحدود" : toPersianNumber(quest.capacity)}
          </Badge>
          <Badge tone="success">
            فعال: {toPersianNumber(quest.activeParticipantCount)}
          </Badge>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <SoftMetric label="قیمت" value={formatPrice(quest)} />
          <SoftMetric label="زمان" value={formatDateRange(quest)} />
        </div>
      </Card>
    </Link>
  );
}

function SoftMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-control border border-border/70 bg-surface-soft px-3 py-2">
      <p className="text-ql-meta text-muted">{label}</p>
      <p className="mt-1 truncate text-ql-body font-semibold text-foreground">
        {value}
      </p>
    </div>
  );
}

function QuestListLoadingState() {
  return (
    <div className="grid gap-3">
      <LoadingSkeleton className="h-24 w-full" />
      <LoadingSkeleton className="h-36 w-full" />
      <LoadingSkeleton className="h-36 w-full" />
    </div>
  );
}

function VerificationLockedState({
  verification
}: {
  verification: CoachVerificationStatusResponse;
}) {
  return (
    <LockedState
      action={
        <Link
          className="inline-flex min-h-control w-full items-center justify-center rounded-control bg-action px-card text-ql-body font-semibold text-white"
          href="/coach/verification"
        >
          احراز هویت
        </Link>
      }
      description={
        verification.verification.reviewReason
          ? `دلیل بررسی: ${verification.verification.reviewReason}`
          : "برای ساخت و مدیریت کوئست، حساب مربی باید تایید شده باشد."
      }
      title="کوئست‌ها پس از تایید مربی فعال می‌شوند."
    />
  );
}

function readVisibilityLabel(visibility: CoachQuestVisibility) {
  return visibility === "PUBLIC" ? "کوئست عمومی" : "کوئست خصوصی";
}

function formatPrice(quest: CoachQuest) {
  if (!quest.priceAmount || quest.priceAmount === "0") {
    return "رایگان";
  }

  return `${toPersianNumber(Number(quest.priceAmount))} ${quest.currencyCode}`;
}

function formatDateRange(quest: CoachQuest) {
  if (!quest.startsAt && !quest.endsAt) {
    return "ثبت نشده";
  }

  if (quest.startsAt && quest.endsAt) {
    return `${formatDate(quest.startsAt)} تا ${formatDate(quest.endsAt)}`;
  }

  return formatDate(quest.startsAt ?? quest.endsAt ?? "");
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium"
  }).format(new Date(value));
}

function toPersianNumber(value: number) {
  return new Intl.NumberFormat("fa-IR", {
    maximumFractionDigits: 0
  }).format(value);
}

function readFriendlyError(message: string) {
  if (message.includes("Unauthorized")) {
    return "برای مشاهده کوئست‌ها دوباره وارد حساب شو.";
  }

  if (
    message.includes("Forbidden") ||
    message.includes("verification") ||
    message.includes("required")
  ) {
    return "دسترسی به کوئست‌ها برای این حساب فعال نیست.";
  }

  return "فهرست کوئست‌ها دریافت نشد. دوباره تلاش کن.";
}
