"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { RequireRole } from "../../../components/auth";
import { CoachAppShell } from "../../../components/shells";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  LoadingSkeleton,
  Modal,
  PageHeader,
  Textarea,
  Toast
} from "../../../components/ui";
import {
  createCoachAthlete,
  getCoachVerificationStatus,
  getSportDisciplines,
  listCoachAthletes,
  type CoachAthleteConnection,
  type CoachAthleteConnectionStatus,
  type CoachAthletesListResponse,
  type CoachVerificationStatusResponse,
  type CreateCoachAthleteResponse,
  type SportDisciplineOption
} from "../../../lib/auth-client";

type FormState = {
  localDisplayName: string;
  phone: string;
  sportDisciplineId: string;
  message: string;
};

const statusLabels: Record<CoachAthleteConnectionStatus, string> = {
  DRAFT: "پیش‌نویس",
  INVITED: "دعوت شده",
  PENDING_ACCEPTANCE: "در انتظار پذیرش",
  PENDING_SETUP: "در انتظار تکمیل اطلاعات",
  ACTIVE: "فعال",
  PAUSED: "متوقف",
  ENDED: "پایان یافته",
  REJECTED: "رد شده",
  CANCELLED: "لغو شده"
};

const statusTones: Record<
  CoachAthleteConnectionStatus,
  "neutral" | "success" | "warning" | "danger"
> = {
  DRAFT: "neutral",
  INVITED: "warning",
  PENDING_ACCEPTANCE: "warning",
  PENDING_SETUP: "warning",
  ACTIVE: "success",
  PAUSED: "neutral",
  ENDED: "neutral",
  REJECTED: "danger",
  CANCELLED: "danger"
};

const initialForm: FormState = {
  localDisplayName: "",
  message: "",
  phone: "",
  sportDisciplineId: ""
};

export default function CoachAthletesPage() {
  return (
    <CoachAppShell title="ورزشکاران">
      <RequireRole allowedRoles={["COACH"]}>
        {({ accessToken }) => <CoachAthletesContent accessToken={accessToken} />}
      </RequireRole>
    </CoachAppShell>
  );
}

function CoachAthletesContent({ accessToken }: { accessToken: string }) {
  const [verification, setVerification] =
    useState<CoachVerificationStatusResponse | null>(null);
  const [data, setData] = useState<CoachAthletesListResponse | null>(null);
  const [disciplines, setDisciplines] = useState<SportDisciplineOption[]>([]);
  const [statusFilter, setStatusFilter] = useState<
    CoachAthleteConnectionStatus | ""
  >("");
  const [form, setForm] = useState<FormState>(initialForm);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const [inviteResult, setInviteResult] =
    useState<CreateCoachAthleteResponse | null>(null);
  const [isInviteResultOpen, setIsInviteResultOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function loadPage(nextStatus = statusFilter) {
    setIsLoading(true);
    setError("");

    try {
      const verificationResult = await getCoachVerificationStatus(accessToken);
      setVerification(verificationResult);

      if (verificationResult.verification.status !== "APPROVED") {
        setData(null);
        setDisciplines([]);
        return;
      }

      const [athletesResult, disciplinesResult] = await Promise.all([
        listCoachAthletes(accessToken, {
          status: nextStatus,
          limit: 20
        }),
        getSportDisciplines()
      ]);
      const approvedDisciplineIds = new Set(
        verificationResult.selectedDisciplines
          .filter((discipline) => discipline.status === "APPROVED")
          .map((discipline) => discipline.sportDisciplineId)
      );

      setData(athletesResult);
      setDisciplines(
        disciplinesResult.sportDisciplines.filter((discipline) =>
          approvedDisciplineIds.has(discipline.id)
        )
      );
    } catch (pageError) {
      setError(
        pageError instanceof Error
          ? pageError.message
          : "اطلاعات دعوت‌ها دریافت نشد."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadPage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  function updateForm(field: keyof FormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleStatusFilter(nextStatus: CoachAthleteConnectionStatus | "") {
    setStatusFilter(nextStatus);
    await loadPage(nextStatus);
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.localDisplayName.trim() || !form.phone.trim() || !form.sportDisciplineId) {
      setFormError("نام، شماره موبایل و رشته ورزشی لازم است.");
      return;
    }

    if (form.message.length > 500) {
      setFormError("متن دعوت حداکثر ۵۰۰ کاراکتر است.");
      return;
    }

    setIsSubmitting(true);
    setFormError("");
    setSuccess("");
    setInviteResult(null);
    setIsInviteResultOpen(false);

    try {
      const result = await createCoachAthlete(accessToken, {
        localDisplayName: form.localDisplayName.trim(),
        message: form.message.trim() || undefined,
        phone: form.phone.trim(),
        sportDisciplineId: form.sportDisciplineId
      });
      setForm(initialForm);
      setInviteResult(result);
      setIsInviteResultOpen(result.delivery === "DEV_SMS_LINK");
      setSuccess(
        result.existingUser
          ? "دعوت داخل QuestLine ثبت شد."
          : "لینک دعوت آماده شد."
      );
      await loadPage(statusFilter);
    } catch (createError) {
      setFormError(
        createError instanceof Error
          ? readFriendlyError(createError.message)
          : "ارسال دعوت انجام نشد."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-section">
      <PageHeader
        kicker="مرکز مربی"
        title="دعوت ورزشکار"
        description="دعوت ورزشکار و مدیریت ارتباط فقط برای مربی تایید شده فعال است."
        action={
          <Link className="text-ql-body font-medium text-secondary" href="/coach/dashboard">
            مرکز مربی
          </Link>
        }
      />

      {isLoading ? (
        <div className="grid gap-3">
          <LoadingSkeleton />
          <LoadingSkeleton className="h-40 w-full" />
        </div>
      ) : null}

      {!isLoading && error ? (
        <ErrorState
          action={<Button onClick={() => void loadPage()}>تلاش دوباره</Button>}
          description={error}
          title="خطا"
        />
      ) : null}

      {!isLoading && !error && verification?.verification.status !== "APPROVED" ? (
        <VerificationRequiredState verification={verification} />
      ) : null}

      {!isLoading && !error && verification?.verification.status === "APPROVED" ? (
        <>
          <InviteAthleteCard
            disciplines={disciplines}
            form={form}
            formError={formError}
            isSubmitting={isSubmitting}
            success={success}
            onChange={updateForm}
            onSubmit={handleCreate}
          />
          {inviteResult ? (
            <InviteResultModal
              inviteResult={inviteResult}
              open={isInviteResultOpen}
              onClose={() => setIsInviteResultOpen(false)}
            />
          ) : null}

          <Card>
            <label className="grid gap-2">
              <span className="text-ql-body font-medium text-foreground">
                فیلتر وضعیت
              </span>
              <select
                className="min-h-control w-full rounded-control border border-border bg-surface-soft px-3 text-right text-ql-body text-foreground outline-none"
                value={statusFilter}
                onChange={(event) =>
                  void handleStatusFilter(event.target.value as CoachAthleteConnectionStatus | "")
                }
              >
                <option value="">همه</option>
                {Object.entries(statusLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </Card>

          {data?.items.length ? (
            <div className="grid gap-3">
              {data.items.map((athlete) => (
                <AthleteListItem athlete={athlete} key={athlete.id} />
              ))}
            </div>
          ) : (
            <EmptyState
              title="هنوز دعوتی ثبت نشده است."
              description="با فرم دعوت ورزشکار، درخواست ارتباط را ثبت کن. مدیریت کامل فقط بعد از پذیرش و فعال‌سازی باز می‌شود."
            />
          )}
        </>
      ) : null}
    </div>
  );
}

function InviteAthleteCard({
  disciplines,
  form,
  formError,
  isSubmitting,
  onChange,
  onSubmit,
  success
}: {
  disciplines: SportDisciplineOption[];
  form: FormState;
  formError: string;
  isSubmitting: boolean;
  onChange: (field: keyof FormState, value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  success: string;
}) {
  return (
    <Card>
      <p className="text-ql-card-title text-foreground">دعوت ورزشکار</p>
      <p className="mt-2 text-ql-body text-secondary">
        دعوت فقط درخواست ارتباط می‌سازد. تا پذیرش و فعال‌سازی، دسترسی عملیاتی باز نمی‌شود.
      </p>
      <form className="mt-4 grid gap-3" onSubmit={onSubmit}>
        {formError ? (
          <Toast description={formError} title="خطا" tone="danger" />
        ) : null}
        {success ? (
          <Toast description={success} title="ثبت شد" tone="success" />
        ) : null}
        <Field label="نام نمایشی نزد مربی">
          <Input
            value={form.localDisplayName}
            onChange={(event) => onChange("localDisplayName", event.target.value)}
          />
        </Field>
        <Field label="شماره موبایل">
          <Input
            dir="ltr"
            inputMode="tel"
            value={form.phone}
            onChange={(event) => onChange("phone", event.target.value)}
          />
        </Field>
        <Field label="رشته ورزشی">
          <select
            className="min-h-control w-full rounded-control border border-border bg-surface-soft px-3 text-right text-ql-body text-foreground outline-none"
            value={form.sportDisciplineId}
            onChange={(event) => onChange("sportDisciplineId", event.target.value)}
          >
            <option value="">انتخاب رشته</option>
            {disciplines.map((discipline) => (
              <option key={discipline.id} value={discipline.id}>
                {discipline.nameFa}
              </option>
            ))}
          </select>
        </Field>
        <Field label="پیام دعوت اختیاری">
          <Textarea
            maxLength={500}
            value={form.message}
            onChange={(event) => onChange("message", event.target.value)}
          />
          <span className="text-ql-meta text-muted">
            {form.message.length}/500
          </span>
        </Field>
        <Button disabled={isSubmitting} type="submit">
          {isSubmitting ? "در حال ارسال..." : "ارسال دعوت"}
        </Button>
      </form>
    </Card>
  );
}

function InviteResultModal({
  inviteResult,
  onClose,
  open
}: {
  inviteResult: CreateCoachAthleteResponse;
  onClose: () => void;
  open: boolean;
}) {
  const [copied, setCopied] = useState<"link" | "text" | "">("");

  async function copyValue(value: string, type: "link" | "text") {
    await navigator.clipboard.writeText(value);
    setCopied(type);
    window.setTimeout(() => setCopied(""), 1600);
  }

  return (
    <Modal
      description="این شماره هنوز ثبت‌نام نکرده است. فعلا لینک زیر را دستی برای ورزشکار ارسال کن."
      footer={
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={onClose}>
            بستن
          </Button>
          <Button
            disabled={!inviteResult.registrationLink}
            onClick={() =>
              void copyValue(inviteResult.registrationLink ?? "", "link")
            }
          >
            {copied === "link" ? "کپی شد" : "کپی لینک"}
          </Button>
        </div>
      }
      open={open && inviteResult.delivery === "DEV_SMS_LINK"}
      title="لینک دعوت آماده است"
    >
      <div className="grid gap-3">
        {inviteResult.registrationLink ? (
          <div className="grid gap-2">
            <p className="text-ql-meta font-medium text-muted">لینک ثبت‌نام</p>
            <div
              className="break-all rounded-control border border-border bg-surface-soft px-3 py-2 text-left font-latin text-ql-meta text-foreground"
              dir="ltr"
            >
              {inviteResult.registrationLink}
            </div>
            <Button
              className="justify-self-start"
              size="sm"
              variant="secondary"
              onClick={() =>
                void copyValue(inviteResult.registrationLink ?? "", "link")
              }
            >
              {copied === "link" ? "کپی شد" : "کپی لینک"}
            </Button>
          </div>
        ) : null}

        {inviteResult.devSmsText ? (
          <div className="grid gap-2 rounded-control border border-border bg-surface p-3">
            <p className="text-ql-meta font-medium text-muted">
              متن پیشنهادی دعوت
            </p>
            <div className="max-h-36 overflow-auto whitespace-pre-line rounded-control border border-border bg-surface-soft p-3 text-ql-body text-secondary">
              {inviteResult.devSmsText}
            </div>
            <Button
              className="justify-self-start"
              size="sm"
              variant="secondary"
              onClick={() =>
                void copyValue(inviteResult.devSmsText ?? "", "text")
              }
            >
              {copied === "text" ? "کپی شد" : "کپی متن"}
            </Button>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}

function AthleteListItem({ athlete }: { athlete: CoachAthleteConnection }) {
  const isActive = athlete.status === "ACTIVE";
  const isPendingSetup = athlete.status === "PENDING_SETUP";

  return (
    <Link href={`/coach/athletes/${athlete.id}`}>
      <Card className="transition-colors hover:border-action">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-ql-card-title text-foreground">
              {athlete.localDisplayName}
            </p>
            <p className="mt-1 text-ql-body text-secondary" dir="ltr">
              {athlete.phone}
            </p>
          </div>
          <Badge tone={statusTones[athlete.status]}>
            {statusLabels[athlete.status]}
          </Badge>
        </div>
        <p className="mt-3 text-ql-body text-secondary">
          {athlete.sportDiscipline.nameFa}
        </p>
        <p className="mt-2 text-ql-meta text-muted">
          {isActive ? "رابطه فعال است." : null}
          {isPendingSetup
            ? "ورزشکار دعوت را قبول کرده و رابطه هنوز فعال نیست."
            : null}
          {!isActive && !isPendingSetup
            ? "مدیریت کامل بعد از پذیرش و فعال‌سازی باز می‌شود."
            : null}
        </p>
        <p className="mt-2 text-ql-meta text-muted">
          {athlete.invitedAt
            ? `دعوت: ${formatDate(athlete.invitedAt)}`
            : `ثبت: ${formatDate(athlete.createdAt)}`}
        </p>
      </Card>
    </Link>
  );
}

function VerificationRequiredState({
  verification
}: {
  verification: CoachVerificationStatusResponse | null;
}) {
  return (
    <Card className="border-warning/30 bg-warning/10">
      <Badge tone="warning">احراز هویت مربی لازم است</Badge>
      <p className="mt-3 text-ql-card-title text-foreground">
        برای دعوت ورزشکار و استفاده از امکانات عملیاتی، ابتدا مدارک و اطلاعات مربی را تکمیل کن.
      </p>
      <p className="mt-2 text-ql-body text-secondary">
        تا زمان تایید، فرم دعوت و اطلاعات عملیاتی ورزشکاران نمایش داده نمی‌شود.
      </p>
      {verification?.verification.reviewReason ? (
        <p className="mt-2 text-ql-body text-secondary">
          دلیل بررسی: {verification.verification.reviewReason}
        </p>
      ) : null}
      <div className="mt-4">
        <Link
          className="inline-flex min-h-control w-full items-center justify-center rounded-control bg-action px-card text-ql-body font-semibold text-white"
          href="/coach/verification"
        >
          احراز هویت
        </Link>
      </div>
    </Card>
  );
}

function Field({ children, label }: { children: ReactNode; label: string }) {
  return (
    <label className="grid gap-2">
      <span className="text-ql-body font-medium text-foreground">{label}</span>
      {children}
    </label>
  );
}

function readFriendlyError(message: string) {
  if (message.includes("discipline")) {
    return "برای این رشته هنوز تایید مربی ثبت نشده است.";
  }

  if (message.includes("already exists")) {
    return "برای این شماره و رشته، دعوت یا ارتباط باز وجود دارد.";
  }

  return message;
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}
