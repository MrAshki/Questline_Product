"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RequireRole } from "../../../components/auth";
import { AuthShell } from "../../../components/shells";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  PageHeader
} from "../../../components/ui";
import {
  listAdminCoachVerifications,
  type AdminCoachVerification,
  type AdminCoachVerificationsListResponse,
  type CoachVerificationStatus
} from "../../../lib/auth-client";

const statusOptions: Array<{ value: CoachVerificationStatus | ""; label: string }> = [
  { value: "", label: "همه" },
  { value: "PENDING_REVIEW", label: "در انتظار بررسی" },
  { value: "NEEDS_MORE_INFO", label: "نیاز به اطلاعات بیشتر" },
  { value: "APPROVED", label: "تایید شده" },
  { value: "REJECTED", label: "رد شده" },
  { value: "SUSPENDED", label: "تعلیق شده" },
  { value: "DRAFT", label: "پیش‌نویس" }
];

const statusLabels: Record<CoachVerificationStatus, string> = {
  DRAFT: "پیش‌نویس",
  PENDING_REVIEW: "در انتظار بررسی",
  NEEDS_MORE_INFO: "نیاز به اطلاعات بیشتر",
  APPROVED: "تایید شده",
  REJECTED: "رد شده",
  SUSPENDED: "تعلیق شده"
};

const statusTones: Record<
  CoachVerificationStatus,
  "neutral" | "success" | "warning" | "danger"
> = {
  DRAFT: "neutral",
  PENDING_REVIEW: "warning",
  NEEDS_MORE_INFO: "warning",
  APPROVED: "success",
  REJECTED: "danger",
  SUSPENDED: "danger"
};

export default function AdminCoachVerificationsPage() {
  return (
    <AuthShell className="max-w-3xl">
      <RequireRole allowedRoles={["SUPER_ADMIN", "MODERATOR"]}>
        {({ accessToken }) => (
          <AdminCoachVerificationsContent accessToken={accessToken} />
        )}
      </RequireRole>
    </AuthShell>
  );
}

function AdminCoachVerificationsContent({
  accessToken
}: {
  accessToken: string;
}) {
  const [data, setData] = useState<AdminCoachVerificationsListResponse | null>(
    null
  );
  const [status, setStatus] = useState<CoachVerificationStatus | "">(
    "PENDING_REVIEW"
  );
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  async function loadList(nextPage = page, nextStatus = status) {
    setIsLoading(true);
    setError("");

    try {
      setData(
        await listAdminCoachVerifications(accessToken, {
          status: nextStatus,
          page: nextPage,
          limit: 10
        })
      );
    } catch (listError) {
      setError(
        listError instanceof Error
          ? listError.message
          : "فهرست درخواست‌ها دریافت نشد."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadList(1, status);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, status]);

  function changeStatus(nextStatus: CoachVerificationStatus | "") {
    setStatus(nextStatus);
    setPage(1);
  }

  function changePage(nextPage: number) {
    setPage(nextPage);
    void loadList(nextPage, status);
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

  return (
    <main className="flex flex-1 flex-col gap-section py-4" dir="rtl">
      <PageHeader
        kicker="بررسی مربیان"
        title="درخواست‌های تایید مربی"
        description="درخواست‌های ارسال‌شده مربیان را بررسی کن."
      />

      <Card>
        <label className="grid gap-2">
          <span className="text-ql-body font-medium text-foreground">
            فیلتر وضعیت
          </span>
          <select
            className="min-h-control w-full rounded-control border border-border bg-surface-soft px-3 text-right text-ql-body text-foreground outline-none"
            value={status}
            onChange={(event) =>
              changeStatus(event.target.value as CoachVerificationStatus | "")
            }
          >
            {statusOptions.map((option) => (
              <option key={option.value || "all"} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </Card>

      {isLoading ? (
        <div className="grid gap-3">
          <LoadingSkeleton />
          <LoadingSkeleton />
          <LoadingSkeleton />
        </div>
      ) : null}

      {!isLoading && error ? (
        <ErrorState
          action={<Button onClick={() => void loadList()}>تلاش دوباره</Button>}
          description={error}
          title="خطا"
        />
      ) : null}

      {!isLoading && !error && data?.items.length === 0 ? (
        <EmptyState
          title="درخواستی پیدا نشد"
          description="با این فیلتر هنوز درخواست تاییدی ثبت نشده است."
        />
      ) : null}

      {!isLoading && !error && data?.items.length ? (
        <div className="grid gap-3">
          {data.items.map((item) => (
            <VerificationListItem item={item} key={item.id} />
          ))}
        </div>
      ) : null}

      {data && data.total > data.limit ? (
        <Card className="flex items-center justify-between gap-3">
          <Button
            disabled={page <= 1 || isLoading}
            variant="secondary"
            onClick={() => changePage(page - 1)}
          >
            قبلی
          </Button>
          <p className="text-ql-body text-secondary">
            صفحه {page} از {totalPages}
          </p>
          <Button
            disabled={page >= totalPages || isLoading}
            variant="secondary"
            onClick={() => changePage(page + 1)}
          >
            بعدی
          </Button>
        </Card>
      ) : null}
    </main>
  );
}

function VerificationListItem({ item }: { item: AdminCoachVerification }) {
  const coachName =
    [item.coachProfile.legalFirstName, item.coachProfile.legalLastName]
      .filter(Boolean)
      .join(" ") ||
    item.coachProfile.publicName ||
    item.user.displayName ||
    "مربی بدون نام";
  const disciplines =
    item.selectedDisciplines
      .map(({ sportDiscipline }) => sportDiscipline.nameFa)
      .join("، ") || "رشته ثبت نشده";

  return (
    <Link href={`/admin/coach-verifications/${item.id}`}>
      <Card className="transition-colors hover:border-action">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-ql-card-title text-foreground">{coachName}</p>
            <p className="mt-1 text-ql-body text-secondary">{item.user.mobile}</p>
          </div>
          <Badge tone={statusTones[item.status]}>{statusLabels[item.status]}</Badge>
        </div>
        <p className="mt-3 text-ql-body text-secondary">{disciplines}</p>
        <p className="mt-2 text-ql-meta text-muted">
          ارسال: {item.submittedAt ? formatDate(item.submittedAt) : "ثبت نشده"}
        </p>
      </Card>
    </Link>
  );
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}
