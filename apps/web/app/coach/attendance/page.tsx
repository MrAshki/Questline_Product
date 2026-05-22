"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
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
  Toast
} from "../../../components/ui";
import {
  getCoachVerificationStatus,
  listCoachAttendance,
  markSessionAttendance,
  type AttendanceStatus,
  type CoachAttendanceListResponse,
  type CoachAttendanceSession,
  type CoachVerificationStatusResponse,
  type SessionStatus
} from "../../../lib/auth-client";

type DateFocus = "today" | "all";

const attendanceOptions: Array<{ value: AttendanceStatus; label: string }> = [
  { value: "PRESENT", label: "حاضر" },
  { value: "ABSENT", label: "غایب" },
  { value: "LATE", label: "دیرکرد" },
  { value: "CANCELLED", label: "لغو شده" },
  { value: "EXCUSED", label: "موجه" }
];

const attendanceFilterOptions: Array<{
  value: AttendanceStatus | "";
  label: string;
}> = [{ value: "", label: "همه" }, ...attendanceOptions];

const attendanceTones: Record<
  AttendanceStatus,
  "neutral" | "success" | "warning" | "danger" | "accent"
> = {
  PRESENT: "success",
  ABSENT: "danger",
  LATE: "warning",
  CANCELLED: "neutral",
  EXCUSED: "accent"
};

const sessionStatusLabels: Record<SessionStatus, string> = {
  SCHEDULED: "برنامه ریزی شده",
  IN_PROGRESS: "در حال انجام",
  COMPLETED: "تکمیل شده",
  CANCELLED: "لغو شده",
  NO_SHOW: "عدم حضور"
};

const sessionStatusTones: Record<
  SessionStatus,
  "neutral" | "success" | "warning" | "danger" | "accent"
> = {
  SCHEDULED: "accent",
  IN_PROGRESS: "warning",
  COMPLETED: "success",
  CANCELLED: "danger",
  NO_SHOW: "danger"
};

export default function CoachAttendancePage() {
  return (
    <CoachAppShell title="حضور و غیاب">
      <RequireRole allowedRoles={["COACH"]}>
        {({ accessToken }) => (
          <CoachAttendanceContent accessToken={accessToken} />
        )}
      </RequireRole>
    </CoachAppShell>
  );
}

function CoachAttendanceContent({ accessToken }: { accessToken: string }) {
  const [verification, setVerification] =
    useState<CoachVerificationStatusResponse | null>(null);
  const [data, setData] = useState<CoachAttendanceListResponse | null>(null);
  const [statusFilter, setStatusFilter] = useState<AttendanceStatus | "">("");
  const [dateFocus, setDateFocus] = useState<DateFocus>("today");
  const [error, setError] = useState("");
  const [toast, setToast] = useState<{
    tone: "success" | "danger";
    title: string;
    description?: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [markingSessionId, setMarkingSessionId] = useState("");

  async function loadPage(
    nextStatus = statusFilter,
    nextDateFocus = dateFocus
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

      const attendance = await listCoachAttendance(accessToken, {
        ...buildDateRange(nextDateFocus),
        status: nextStatus,
        limit: 20
      });
      setData(attendance);
    } catch (pageError) {
      setError(
        pageError instanceof Error
          ? readFriendlyError(pageError.message)
          : "فهرست حضور و غیاب دریافت نشد."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadPage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  async function handleStatusFilter(nextStatus: AttendanceStatus | "") {
    setStatusFilter(nextStatus);
    await loadPage(nextStatus, dateFocus);
  }

  async function handleDateFocus(nextDateFocus: DateFocus) {
    setDateFocus(nextDateFocus);
    await loadPage(statusFilter, nextDateFocus);
  }

  async function handleMark(
    session: CoachAttendanceSession,
    status: AttendanceStatus
  ) {
    setMarkingSessionId(session.session.id);
    setToast(null);

    try {
      const updated = await markSessionAttendance(
        accessToken,
        session.session.id,
        { status }
      );
      setData((current) =>
        current
          ? {
              ...current,
              items: current.items.map((item) =>
                item.session.id === updated.session.id ? updated : item
              )
            }
          : current
      );
      setToast({ tone: "success", title: "حضور ثبت شد." });
      await loadPage(statusFilter, dateFocus);
    } catch (markError) {
      setToast({
        tone: "danger",
        title: "ثبت انجام نشد",
        description:
          markError instanceof Error
            ? readFriendlyError(markError.message)
            : "ثبت حضور انجام نشد. دوباره تلاش کن."
      });
    } finally {
      setMarkingSessionId("");
    }
  }

  const isApproved = verification?.verification.status === "APPROVED";
  const summary = useMemo(() => buildSummary(data?.items ?? []), [data]);

  return (
    <div className="flex flex-col gap-3.5" dir="rtl">
      <AttendanceHeader />

      {toast ? (
        <Toast
          description={toast.description}
          title={toast.title}
          tone={toast.tone}
        />
      ) : null}

      {isLoading ? <AttendanceLoadingState /> : null}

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
          <AttendanceFilters
            dateFocus={dateFocus}
            statusFilter={statusFilter}
            onDateFocusChange={(nextDateFocus) =>
              void handleDateFocus(nextDateFocus)
            }
            onStatusChange={(nextStatus) => void handleStatusFilter(nextStatus)}
          />

          <AttendanceSummaryCard
            dateFocus={dateFocus}
            markedCount={summary.markedCount}
            total={summary.total}
            unmarkedCount={summary.unmarkedCount}
          />

          {data?.items.length ? (
            <section className="grid gap-3">
              <p className="px-1 text-ql-meta text-muted">
                {toPersianNumber(data.total)} جلسه
              </p>
              {data.items.map((item) => (
                <AttendanceSessionCard
                  item={item}
                  isMarking={markingSessionId === item.session.id}
                  key={item.session.id}
                  onMark={(status) => void handleMark(item, status)}
                />
              ))}
            </section>
          ) : (
            <EmptyState
              description={readEmptyDescription(dateFocus, statusFilter)}
              title="جلسه‌ای در این فیلتر نیست."
            />
          )}
        </>
      ) : null}
    </div>
  );
}

function AttendanceHeader() {
  return (
    <header className="pb-1 pt-2 text-right">
      <p className="text-ql-meta font-semibold text-accent">ثبت سریع</p>
      <h1 className="mt-1.5 font-heading text-ql-title text-foreground">
        حضور و غیاب
      </h1>
      <p className="mt-1 text-ql-body text-secondary">
        وضعیت جلسات امروز را با چند لمس ثبت کن.
      </p>
    </header>
  );
}

function AttendanceFilters({
  dateFocus,
  onDateFocusChange,
  onStatusChange,
  statusFilter
}: {
  dateFocus: DateFocus;
  onDateFocusChange: (focus: DateFocus) => void;
  onStatusChange: (status: AttendanceStatus | "") => void;
  statusFilter: AttendanceStatus | "";
}) {
  return (
    <section className="grid gap-2.5">
      <div className="grid grid-cols-2 gap-2">
        <FilterButton
          active={dateFocus === "today"}
          label="امروز"
          onClick={() => onDateFocusChange("today")}
        />
        <FilterButton
          active={dateFocus === "all"}
          label="همه تاریخ‌ها"
          onClick={() => onDateFocusChange("all")}
        />
      </div>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist">
        {attendanceFilterOptions.map((option) => (
          <FilterButton
            active={statusFilter === option.value}
            key={option.value || "all"}
            label={option.label}
            onClick={() => onStatusChange(option.value)}
            role="tab"
          />
        ))}
      </div>
    </section>
  );
}

function FilterButton({
  active,
  label,
  onClick,
  role
}: {
  active: boolean;
  label: string;
  onClick: () => void;
  role?: "tab";
}) {
  return (
    <button
      aria-selected={role === "tab" ? active : undefined}
      className={[
        "min-h-10 shrink-0 rounded-full border px-3 text-ql-meta font-semibold shadow-soft transition-colors",
        active
          ? "border-action bg-action text-white"
          : "border-border bg-white text-secondary"
      ].join(" ")}
      onClick={onClick}
      role={role}
      type="button"
    >
      {label}
    </button>
  );
}

function AttendanceSummaryCard({
  dateFocus,
  markedCount,
  total,
  unmarkedCount
}: {
  dateFocus: DateFocus;
  markedCount: number;
  total: number;
  unmarkedCount: number;
}) {
  return (
    <Card className="relative isolate overflow-hidden border-priority/20 bg-priority p-5 text-white shadow-surface">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_18%_18%,rgba(16,169,154,0.28),transparent_30%),linear-gradient(145deg,#071426_0%,#0d2036_58%,#071426_100%)]" />
      <div className="absolute -bottom-14 -left-8 -z-10 size-40 rounded-full bg-white/8 blur-2xl" />
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-ql-meta text-white/68">
            {dateFocus === "today" ? "امروز" : "همه جلسات"}
          </p>
          <h2 className="mt-2 font-heading text-xl font-bold">
            {toPersianNumber(unmarkedCount)} ثبت نشده
          </h2>
          <p className="mt-2 text-ql-body text-white/72">
            {toPersianNumber(markedCount)} از {toPersianNumber(total)} جلسه ثبت شده است.
          </p>
        </div>
        <span className="grid size-12 shrink-0 place-items-center rounded-control bg-white/10 text-white">
          <AttendanceIcon />
        </span>
      </div>
    </Card>
  );
}

function AttendanceSessionCard({
  isMarking,
  item,
  onMark
}: {
  isMarking: boolean;
  item: CoachAttendanceSession;
  onMark: (status: AttendanceStatus) => void;
}) {
  const athleteName = readAthleteName(item);

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-ql-card-title text-foreground">{athleteName}</p>
          <p className="mt-1 text-ql-meta text-secondary">
            {item.session.sportDiscipline.nameFa}
          </p>
        </div>
        <Badge tone={sessionStatusTones[item.session.status]}>
          {sessionStatusLabels[item.session.status]}
        </Badge>
      </div>

      <div className="mt-3 grid grid-cols-[1fr_auto] items-center gap-3 rounded-control border border-border/70 bg-surface-soft px-3 py-2">
        <p className="text-ql-body font-medium text-foreground">
          {formatDate(item.session.startsAt)}
        </p>
        <p className="text-ql-body text-secondary" dir="ltr">
          {formatTime(item.session.startsAt)} - {formatTime(item.session.endsAt)}
        </p>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Badge
          tone={
            item.attendance
              ? attendanceTones[item.attendance.status]
              : "neutral"
          }
        >
          {item.attendance
            ? readAttendanceLabel(item.attendance.status)
            : "ثبت نشده"}
        </Badge>
        <span className="text-ql-meta text-muted">
          {item.session.relationship.localDisplayName}
        </span>
      </div>

      {item.attendance?.note ? (
        <p className="mt-3 rounded-control border border-border/70 bg-white px-3 py-2 text-ql-meta text-secondary">
          {item.attendance.note}
        </p>
      ) : null}

      <div className="mt-3 grid grid-cols-3 gap-2">
        {attendanceOptions.map((option) => {
          const isActive = item.attendance?.status === option.value;

          return (
            <button
              className={[
                "min-h-10 rounded-control border px-2 text-ql-meta font-semibold shadow-soft transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                isActive
                  ? "border-action bg-action text-white"
                  : "border-border bg-white text-secondary"
              ].join(" ")}
              disabled={isMarking}
              key={option.value}
              onClick={() => onMark(option.value)}
              type="button"
            >
              {isMarking && isActive ? "ثبت..." : option.label}
            </button>
          );
        })}
      </div>
    </Card>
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
          : "برای ثبت حضور و غیاب، احراز هویت مربی باید تایید شده باشد."
      }
      title="حضور و غیاب پس از تایید مربی فعال می شود."
    />
  );
}

function AttendanceLoadingState() {
  return (
    <div className="grid gap-3">
      <LoadingSkeleton className="h-10 w-full" />
      <LoadingSkeleton className="h-36 w-full" />
      <LoadingSkeleton className="h-44 w-full" />
      <LoadingSkeleton className="h-44 w-full" />
    </div>
  );
}

function buildSummary(items: CoachAttendanceSession[]) {
  const markedCount = items.filter((item) => item.attendance).length;

  return {
    markedCount,
    total: items.length,
    unmarkedCount: items.length - markedCount
  };
}

function buildDateRange(dateFocus: DateFocus) {
  if (dateFocus === "all") {
    return {};
  }

  const from = new Date();
  from.setHours(0, 0, 0, 0);

  const to = new Date();
  to.setHours(23, 59, 59, 999);

  return {
    from: from.toISOString(),
    to: to.toISOString()
  };
}

function readEmptyDescription(
  dateFocus: DateFocus,
  statusFilter: AttendanceStatus | ""
): string {
  if (dateFocus === "today" && statusFilter) {
    return "فیلتر امروز و وضعیت انتخاب‌شده ممکن است جلسه‌ها را پنهان کند. برای دیدن همه، «همه تاریخ‌ها» و سپس «همه» را انتخاب کن.";
  }

  if (dateFocus === "today") {
    return "برای امروز جلسه‌ای پیدا نشد. اگر جلسه‌ها در تاریخ دیگری هستند، «همه تاریخ‌ها» را انتخاب کن.";
  }

  if (statusFilter) {
    return "برای وضعیت انتخاب‌شده جلسه‌ای پیدا نشد. برای دیدن همه وضعیت‌ها، فیلتر «همه» را انتخاب کن.";
  }

  return "هنوز جلسه‌ای برای نمایش در فهرست حضور و غیاب وجود ندارد.";
}

function readAthleteName(item: CoachAttendanceSession): string {
  return (
    item.session.athlete.displayName ||
    item.session.athlete.publicName ||
    item.session.relationship.localDisplayName ||
    "ورزشکار"
  );
}

function readAttendanceLabel(status: AttendanceStatus): string {
  return (
    attendanceOptions.find((option) => option.value === status)?.label ??
    "ثبت شده"
  );
}

function readFriendlyError(message: string): string {
  if (message.includes("Unauthorized")) {
    return "برای ادامه دوباره وارد حساب شوید.";
  }

  if (
    message.includes("Forbidden") ||
    message.includes("required") ||
    message.includes("verification")
  ) {
    return "دسترسی حضور و غیاب برای این حساب فعال نیست.";
  }

  if (message.includes("not found")) {
    return "جلسه پیدا نشد.";
  }

  return "ثبت حضور انجام نشد. دوباره تلاش کن.";
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium"
  }).format(new Date(value));
}

function formatTime(value: string): string {
  return new Intl.DateTimeFormat("fa-IR", {
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

function toPersianNumber(value: number) {
  return new Intl.NumberFormat("fa-IR", {
    maximumFractionDigits: 0
  }).format(value);
}

function AttendanceIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-6"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        d="M9 11.5 11.2 14 16 8.5M7 3.5h10A2.5 2.5 0 0 1 19.5 6v12A2.5 2.5 0 0 1 17 20.5H7A2.5 2.5 0 0 1 4.5 18V6A2.5 2.5 0 0 1 7 3.5Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.9"
      />
    </svg>
  );
}
