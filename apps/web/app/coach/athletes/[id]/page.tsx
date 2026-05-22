"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { RequireRole } from "../../../../components/auth";
import { CoachAppShell } from "../../../../components/shells";
import {
  Badge,
  Button,
  Card,
  ErrorState,
  Input,
  LoadingSkeleton,
  LockedState,
  Modal,
  PageHeader,
  Toast
} from "../../../../components/ui";
import {
  deleteCoachAthlete,
  getCoachAthlete,
  getCoachVerificationStatus,
  updateCoachAthlete,
  type CoachAthleteConnection,
  type CoachAthleteConnectionStatus,
  type CoachVerificationStatusResponse
} from "../../../../lib/auth-client";

type ManualStatus = Extract<
  CoachAthleteConnectionStatus,
  "ACTIVE" | "PAUSED" | "ENDED" | "CANCELLED"
>;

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

const activeStatusActions: Array<{ status: ManualStatus; label: string }> = [
  { status: "PAUSED", label: "توقف موقت" },
  { status: "ENDED", label: "پایان ارتباط" },
  { status: "CANCELLED", label: "لغو ارتباط" }
];

const pendingStatusActions: Array<{ status: ManualStatus; label: string }> = [
  { status: "CANCELLED", label: "لغو دعوت" }
];

const placeholderCards = [
  "جلسات این ورزشکار",
  "حضور و غیاب",
  "پرداخت‌ها",
  "پیام‌ها"
];

export default function CoachAthleteDetailPage() {
  return (
    <CoachAppShell maxWidth="mobile" title="جزئیات دعوت">
      <RequireRole allowedRoles={["COACH"]}>
        {({ accessToken }) => (
          <CoachAthleteDetailContent accessToken={accessToken} />
        )}
      </RequireRole>
    </CoachAppShell>
  );
}

function CoachAthleteDetailContent({ accessToken }: { accessToken: string }) {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params.id;
  const [verification, setVerification] =
    useState<CoachVerificationStatusResponse | null>(null);
  const [athlete, setAthlete] = useState<CoachAthleteConnection | null>(null);
  const [localDisplayName, setLocalDisplayName] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isActivateModalOpen, setIsActivateModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  async function loadPage() {
    setIsLoading(true);
    setError("");

    try {
      const verificationResult = await getCoachVerificationStatus(accessToken);
      setVerification(verificationResult);

      if (verificationResult.verification.status !== "APPROVED") {
        setAthlete(null);
        return;
      }

      const athleteResult = await getCoachAthlete(accessToken, id);
      setAthlete(athleteResult);
      setLocalDisplayName(athleteResult.localDisplayName);
    } catch (pageError) {
      setError(
        pageError instanceof Error
          ? pageError.message
          : "اطلاعات دعوت دریافت نشد."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadPage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, id]);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!athlete || !localDisplayName.trim()) {
      setError("نام نمایشی لازم است.");
      return;
    }

    setIsSaving(true);
    setError("");
    setSuccess("");

    try {
      const result = await updateCoachAthlete(accessToken, athlete.id, {
        localDisplayName: localDisplayName.trim()
      });
      setAthlete(result);
      setLocalDisplayName(result.localDisplayName);
      setSuccess("نام نمایشی به‌روزرسانی شد.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "ذخیره انجام نشد.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleStatus(status: ManualStatus) {
    if (!athlete) {
      return;
    }

    setIsSaving(true);
    setError("");
    setSuccess("");

    try {
      const result = await updateCoachAthlete(accessToken, athlete.id, { status });
      setAthlete(result);
      setSuccess("وضعیت ارتباط به‌روزرسانی شد.");
    } catch (statusError) {
      setError(
        statusError instanceof Error ? statusError.message : "تغییر وضعیت انجام نشد."
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleActivate() {
    if (!athlete) {
      return;
    }

    setIsSaving(true);
    setError("");
    setSuccess("");

    try {
      const result = await updateCoachAthlete(accessToken, athlete.id, {
        status: "ACTIVE"
      });
      setAthlete(result);
      setIsActivateModalOpen(false);
      setSuccess("رابطه فعال شد.");
    } catch (activateError) {
      setError(
        activateError instanceof Error
          ? activateError.message
          : "فعال‌سازی رابطه انجام نشد."
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (!athlete || !window.confirm("این ارتباط حذف شود؟")) {
      return;
    }

    setIsDeleting(true);
    setError("");

    try {
      await deleteCoachAthlete(accessToken, athlete.id);
      router.replace("/coach/athletes");
    } catch (deleteError) {
      setError(
        deleteError instanceof Error ? deleteError.message : "حذف ارتباط انجام نشد."
      );
      setIsDeleting(false);
    }
  }

  const isActive = athlete?.status === "ACTIVE";
  const isPendingSetup = athlete?.status === "PENDING_SETUP";

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        kicker="ورزشکاران"
        title={athlete?.localDisplayName || "جزئیات دعوت"}
        description={
          isActive
            ? "رابطه فعال است و عملیات مربی از اینجا مدیریت می‌شود."
            : isPendingSetup
              ? "ورزشکار دعوت را قبول کرده است، اما رابطه هنوز فعال نشده."
              : "رابطه هنوز فعال نیست. مدیریت کامل بعد از پذیرش و فعال‌سازی باز می‌شود."
        }
        action={
          <Link className="text-ql-body font-medium text-secondary" href="/coach/athletes">
            بازگشت
          </Link>
        }
      />

      {isLoading ? (
        <div className="grid gap-3">
          <LoadingSkeleton />
          <LoadingSkeleton className="h-40 w-full" />
        </div>
      ) : null}

      {!isLoading && error && !athlete ? (
        <ErrorState
          action={<Button onClick={() => void loadPage()}>تلاش دوباره</Button>}
          description={error}
          title="خطا"
        />
      ) : null}

      {!isLoading && verification?.verification.status !== "APPROVED" ? (
        <VerificationRequiredState verification={verification} />
      ) : null}

      {!isLoading && athlete ? (
        <>
          {error ? <Toast description={error} title="خطا" tone="danger" /> : null}
          {success ? (
            <Toast description={success} title="ثبت شد" tone="success" />
          ) : null}

          <OverviewCard athlete={athlete} />

          {isPendingSetup ? (
            <PendingSetupReviewState />
          ) : null}

          {!isActive && !isPendingSetup ? (
            <LockedState
              title="رابطه هنوز فعال نیست."
              description="این دعوت هنوز به رابطه عملیاتی تبدیل نشده است. جلسات، پرداخت، حضور و پیام‌رسانی بعد از پذیرش و فعال‌سازی باز می‌شود."
            />
          ) : null}

          <Card>
            <p className="text-ql-card-title text-foreground">ویرایش نام نمایشی</p>
            <form className="mt-4 grid gap-3" onSubmit={handleSave}>
              <Field label="نام نمایشی نزد مربی">
                <Input
                  value={localDisplayName}
                  onChange={(event) => setLocalDisplayName(event.target.value)}
                />
              </Field>
              <Button disabled={isSaving} type="submit">
                {isSaving ? "در حال ذخیره..." : "ذخیره تغییرات"}
              </Button>
            </form>
          </Card>

          {isPendingSetup ? (
            <Card className="border-border/70 bg-surface-soft">
              <p className="text-ql-card-title text-foreground">فعال‌سازی رابطه</p>
              <p className="mt-2 text-ql-body text-secondary">
                بعد از فعال‌سازی، این رابطه فعال ثبت می‌شود. امکانات عملیاتی در مراحل بعد اضافه می‌شوند.
              </p>
              <Button
                className="mt-4 w-full"
                disabled={isSaving}
                onClick={() => setIsActivateModalOpen(true)}
              >
                فعال‌سازی رابطه
              </Button>
            </Card>
          ) : (
            <Card>
              <p className="text-ql-card-title text-foreground">اقدام‌های وضعیت</p>
              <div className="mt-4 grid gap-3">
                {(isActive ? activeStatusActions : pendingStatusActions).map((action) => (
                  <Button
                    disabled={isSaving || athlete.status === action.status}
                    key={action.status}
                    variant={action.status === "PAUSED" ? "secondary" : "danger"}
                    onClick={() => void handleStatus(action.status)}
                  >
                    {action.label}
                  </Button>
                ))}
              </div>
            </Card>
          )}

          <div className="grid gap-3 sm:grid-cols-3">
            {placeholderCards.map((title) => (
              <Card
                className={!isActive ? "border-border/70 bg-surface-soft opacity-80" : undefined}
                key={title}
              >
                <p className="text-ql-card-title text-foreground">{title}</p>
                <p className="mt-2 text-ql-body text-secondary">
                  {isActive
                    ? "در مرحله بعد فعال می‌شود."
                    : "قفل است و بعد از فعال شدن رابطه در دسترس قرار می‌گیرد."}
                </p>
              </Card>
            ))}
          </div>

          <Button
            disabled={isDeleting}
            variant="danger"
            onClick={() => void handleDelete()}
          >
            {isDeleting ? "در حال حذف..." : "حذف ارتباط"}
          </Button>

          <Modal
            description="بعد از فعال‌سازی، این رابطه به عنوان رابطه فعال مربی و ورزشکار ثبت می‌شود. امکانات عملیاتی در مراحل بعد اضافه می‌شوند."
            footer={
              <div className="grid grid-cols-2 gap-3">
                <Button
                  disabled={isSaving}
                  variant="secondary"
                  onClick={() => setIsActivateModalOpen(false)}
                >
                  لغو
                </Button>
                <Button
                  disabled={isSaving}
                  onClick={() => void handleActivate()}
                >
                  فعال‌سازی
                </Button>
              </div>
            }
            open={isActivateModalOpen}
            title="فعال‌سازی رابطه"
          />
        </>
      ) : null}
    </div>
  );
}

function OverviewCard({ athlete }: { athlete: CoachAthleteConnection }) {
  return (
    <Card>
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
      <div className="mt-4 grid gap-3 text-ql-body text-secondary">
        <InfoLine label="رشته" value={athlete.sportDiscipline.nameFa} />
        <InfoLine
          label="دعوت"
          value={athlete.invitedAt ? formatDate(athlete.invitedAt) : null}
        />
        <InfoLine
          label="پذیرش"
          value={athlete.acceptedAt ? formatDate(athlete.acceptedAt) : null}
        />
        <InfoLine
          label="فعال‌سازی"
          value={athlete.activatedAt ? formatDate(athlete.activatedAt) : null}
        />
        <InfoLine
          label="کاربر متصل"
          value={athlete.athleteUser?.displayName || athlete.athleteUser?.mobile}
        />
        <InfoLine
          label="پروفایل ورزشکار"
          value={athlete.athleteProfile?.publicName || athlete.athleteProfile?.city}
        />
      </div>
    </Card>
  );
}

function PendingSetupReviewState() {
  return (
    <LockedState
      title="در انتظار تکمیل اطلاعات"
      description={
        <span className="grid gap-2">
          <span>ورزشکار دعوت را قبول کرده است، اما رابطه هنوز فعال نشده.</span>
          <span>فعال‌سازی رابطه در مرحله بعد اضافه می‌شود.</span>
          <span>
            نمایش جزئیات تکمیل اطلاعات بعد از ذخیره‌سازی دائمی این مرحله اضافه می‌شود.
          </span>
        </span>
      }
    />
  );
}

function VerificationRequiredState({
  verification
}: {
  verification: CoachVerificationStatusResponse | null;
}) {
  return (
    <Card className="border-warning/30 bg-warning/10">
      <Badge tone="warning">تایید مربی لازم است</Badge>
      <p className="mt-3 text-ql-card-title text-foreground">
        برای دعوت و مدیریت ارتباط ورزشکار، حساب مربی باید تایید شده باشد.
      </p>
      {verification?.verification.reviewReason ? (
        <p className="mt-2 text-ql-body text-secondary">
          دلیل بررسی: {verification.verification.reviewReason}
        </p>
      ) : null}
      <div className="mt-4">
        <LinkButton href="/coach/verification">رفتن به تایید مربی</LinkButton>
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

function InfoLine({
  label,
  value
}: {
  label: string;
  value: string | null | undefined;
}) {
  return (
    <div>
      <p className="text-ql-meta font-medium text-muted">{label}</p>
      <p className="mt-1 break-words">{value || "ثبت نشده"}</p>
    </div>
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

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}
