"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { RequireRole } from "../../../../components/auth";
import { CoachAppShell } from "../../../../components/shells";
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  LoadingSkeleton,
  LockedState,
  Modal,
  PageHeader,
  Textarea,
  Toast
} from "../../../../components/ui";
import {
  createCoachSession,
  getCoachVerificationStatus,
  listCoachAthletes,
  type CoachAthleteConnection,
  type CoachVerificationStatusResponse
} from "../../../../lib/auth-client";
import { parsePersianDateTime } from "../../../../lib/persian-date";

type FormState = {
  coachAthleteConnectionId: string;
  sessionDate: string;
  startsAtTime: string;
  endsAtTime: string;
  coachNote: string;
};

const initialForm: FormState = {
  coachAthleteConnectionId: "",
  sessionDate: "",
  startsAtTime: "",
  endsAtTime: "",
  coachNote: ""
};

const athleteConflictFollowUpMessage =
  "سلام، برای این بازه زمانی یک جلسه دیگر در برنامه‌ات ثبت شده است. لطفاً برای هماهنگی زمان جلسه با من تماس بگیر.";

export default function NewCoachSessionPage() {
  return (
    <CoachAppShell maxWidth="mobile" title="جلسه جدید">
      <RequireRole allowedRoles={["COACH"]}>
        {({ accessToken }) => (
          <NewCoachSessionContent accessToken={accessToken} />
        )}
      </RequireRole>
    </CoachAppShell>
  );
}

function NewCoachSessionContent({ accessToken }: { accessToken: string }) {
  const router = useRouter();
  const [verification, setVerification] =
    useState<CoachVerificationStatusResponse | null>(null);
  const [relationships, setRelationships] = useState<CoachAthleteConnection[]>(
    []
  );
  const [form, setForm] = useState<FormState>(initialForm);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const [isAthleteConflictModalOpen, setIsAthleteConflictModalOpen] =
    useState(false);
  const [isFollowUpModalOpen, setIsFollowUpModalOpen] = useState(false);
  const [copyState, setCopyState] = useState<"copied" | "">("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function loadPage() {
    setIsLoading(true);
    setError("");

    try {
      const verificationResult = await getCoachVerificationStatus(accessToken);
      setVerification(verificationResult);

      if (verificationResult.verification.status !== "APPROVED") {
        setRelationships([]);
        return;
      }

      const activeRelationships = await listCoachAthletes(accessToken, {
        status: "ACTIVE",
        limit: 50
      });
      const nextRelationships = activeRelationships.items;
      const requestedRelationshipId = new URLSearchParams(
        window.location.search
      ).get("relationshipId");
      const selectedRelationship = nextRelationships.find(
        (relationship) => relationship.id === requestedRelationshipId
      );

      setRelationships(nextRelationships);

      if (selectedRelationship) {
        setForm((current) => ({
          ...current,
          coachAthleteConnectionId: selectedRelationship.id
        }));
      }
    } catch (pageError) {
      setError(
        pageError instanceof Error
          ? pageError.message
          : "اطلاعات ساخت جلسه دریافت نشد."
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const validationError = validateForm(form);

    if (validationError) {
      setFormError(validationError);
      return;
    }

    const dateTimes = buildSessionDateTimes(form);

    if (!dateTimes.ok) {
      setFormError(dateTimes.error);
      return;
    }

    setIsSubmitting(true);
    setFormError("");
    setSuccess("");

    try {
      await createCoachSession(accessToken, {
        coachAthleteConnectionId: form.coachAthleteConnectionId,
        startsAt: dateTimes.startsAt.toISOString(),
        endsAt: dateTimes.endsAt.toISOString(),
        coachNote: form.coachNote.trim() || undefined
      });
      setSuccess("جلسه ساخته شد.");
      window.setTimeout(() => router.push("/coach/sessions"), 700);
    } catch (submitError) {
      const message = submitError instanceof Error ? submitError.message : "";

      if (isAthleteOverlapError(message)) {
        setIsAthleteConflictModalOpen(true);
      } else {
        setFormError(readCreateSessionError(message));
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleOpenFollowUpModal() {
    setIsAthleteConflictModalOpen(false);
    setIsFollowUpModalOpen(true);
    setCopyState("");
  }

  async function handleCopyFollowUpMessage() {
    await navigator.clipboard.writeText(athleteConflictFollowUpMessage);
    setCopyState("copied");
    window.setTimeout(() => setCopyState(""), 1600);
  }

  const isApproved = verification?.verification.status === "APPROVED";

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        kicker="مرکز مربی"
        title="جلسه جدید"
        description="برای یک رابطه فعال، زمان شروع و پایان جلسه تمرینی را ثبت کن."
        action={
          <Link
            className="text-ql-body font-medium text-secondary"
            href="/coach/sessions"
          >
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

      {!isLoading && !error && isApproved && !relationships.length ? (
        <EmptyState
          action={
            <Link
              className="inline-flex min-h-control w-full items-center justify-center rounded-control bg-action px-card text-ql-body font-semibold text-white"
              href="/coach/athletes"
            >
              مشاهده ورزشکاران
            </Link>
          }
          title="رابطه فعالی نداری"
          description="برای ساخت جلسه، ابتدا باید رابطه مربی و ورزشکار فعال شده باشد."
        />
      ) : null}

      {!isLoading && !error && isApproved && relationships.length ? (
        <CreateSessionForm
          form={form}
          formError={formError}
          isSubmitting={isSubmitting}
          relationships={relationships}
          success={success}
          onChange={updateForm}
          onSubmit={handleSubmit}
        />
      ) : null}

      <Modal
        description="برای این بازه زمانی، این ورزشکار از قبل جلسه دیگری دارد. بهتر است قبل از ثبت جلسه، زمان را با ورزشکار هماهنگ کنی."
        footer={
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="secondary"
              onClick={() => setIsAthleteConflictModalOpen(false)}
            >
              برگشت
            </Button>
            <Button onClick={handleOpenFollowUpModal}>پیگیری</Button>
          </div>
        }
        open={isAthleteConflictModalOpen}
        title="این ورزشکار در این ساعت جلسه دیگری دارد"
      />

      <Modal
        description="می‌توانی این پیام آماده را برای ورزشکار ارسال یا کپی کنی و از او بخواهی درباره تداخل ساعت با تو تماس بگیرد."
        footer={
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="secondary"
              onClick={() => setIsFollowUpModalOpen(false)}
            >
              بستن
            </Button>
            <Button onClick={() => void handleCopyFollowUpMessage()}>
              {copyState === "copied" ? "کپی شد" : "کپی متن"}
            </Button>
          </div>
        }
        open={isFollowUpModalOpen}
        title="پیگیری با ورزشکار"
      >
        <div className="rounded-control border border-border bg-surface-soft p-3 text-ql-body text-secondary">
          {athleteConflictFollowUpMessage}
        </div>
      </Modal>
    </div>
  );
}

function CreateSessionForm({
  form,
  formError,
  isSubmitting,
  onChange,
  onSubmit,
  relationships,
  success
}: {
  form: FormState;
  formError: string;
  isSubmitting: boolean;
  onChange: (field: keyof FormState, value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  relationships: CoachAthleteConnection[];
  success: string;
}) {
  return (
    <Card>
      <form className="grid gap-3" onSubmit={onSubmit}>
        {formError ? (
          <Toast description={formError} title="خطا" tone="danger" />
        ) : null}
        {success ? (
          <Toast description={success} title="ثبت شد" tone="success" />
        ) : null}

        <Field label="ورزشکار">
          <select
            className="min-h-control w-full rounded-control border border-border bg-surface-soft px-3 text-right text-ql-body text-foreground outline-none transition-colors focus:border-action"
            value={form.coachAthleteConnectionId}
            onChange={(event) =>
              onChange("coachAthleteConnectionId", event.target.value)
            }
          >
            <option value="">انتخاب ورزشکار</option>
            {relationships.map((relationship) => (
              <option key={relationship.id} value={relationship.id}>
                {relationship.localDisplayName} -{" "}
                {relationship.sportDiscipline.nameFa}
              </option>
            ))}
          </select>
        </Field>

        <Field
          helper="تاریخ را به شمسی وارد کن؛ مثال: ۱۴۰۳/۱۲/۱۰"
          label="تاریخ جلسه"
        >
          <Input
            dir="ltr"
            inputMode="numeric"
            placeholder="مثلاً ۱۴۰۳/۱۲/۱۰"
            type="text"
            value={form.sessionDate}
            onChange={(event) => onChange("sessionDate", event.target.value)}
          />
        </Field>

        <Field label="زمان شروع">
          <Input
            dir="ltr"
            type="time"
            value={form.startsAtTime}
            onChange={(event) => onChange("startsAtTime", event.target.value)}
          />
        </Field>

        <Field label="زمان پایان">
          <Input
            dir="ltr"
            type="time"
            value={form.endsAtTime}
            onChange={(event) => onChange("endsAtTime", event.target.value)}
          />
        </Field>

        <Field label="یادداشت مربی">
          <Textarea
            maxLength={1000}
            value={form.coachNote}
            onChange={(event) => onChange("coachNote", event.target.value)}
          />
          <span className="text-ql-meta text-muted">
            {form.coachNote.length}/1000
          </span>
        </Field>

        <Button disabled={isSubmitting} type="submit">
          {isSubmitting ? "در حال ساخت..." : "ساخت جلسه"}
        </Button>
      </form>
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
          : "برای ساخت جلسه، احراز هویت مربی باید تایید شده باشد."
      }
      title="ساخت جلسه پس از تایید مربی فعال می‌شود."
    />
  );
}

function Field({
  children,
  helper,
  label
}: {
  children: ReactNode;
  helper?: string;
  label: string;
}) {
  return (
    <label className="grid gap-2">
      <span className="text-ql-body font-medium text-foreground">{label}</span>
      {children}
      {helper ? <span className="text-ql-meta text-muted">{helper}</span> : null}
    </label>
  );
}

function validateForm(form: FormState): string {
  if (!form.coachAthleteConnectionId) {
    return "انتخاب ورزشکار لازم است.";
  }

  if (!form.sessionDate.trim()) {
    return "تاریخ جلسه لازم است.";
  }

  if (!form.startsAtTime) {
    return "زمان شروع لازم است.";
  }

  if (!form.endsAtTime) {
    return "زمان پایان لازم است.";
  }

  const dateTimes = buildSessionDateTimes(form);

  if (!dateTimes.ok) {
    return dateTimes.error;
  }

  if (form.coachNote.length > 1000) {
    return "یادداشت مربی حداکثر ۱۰۰۰ کاراکتر است.";
  }

  return "";
}

function buildSessionDateTimes(form: FormState):
  | {
      ok: true;
      startsAt: Date;
      endsAt: Date;
    }
  | {
      ok: false;
      error: string;
    } {
  const startsAt = parsePersianDateTime(form.sessionDate, form.startsAtTime);
  const endsAt = parsePersianDateTime(form.sessionDate, form.endsAtTime);

  if (!startsAt.ok || !endsAt.ok) {
    const hasInvalidDate =
      (!startsAt.ok && startsAt.error === "INVALID_DATE") ||
      (!endsAt.ok && endsAt.error === "INVALID_DATE");

    return {
      ok: false,
      error: hasInvalidDate
        ? "تاریخ جلسه معتبر نیست. مثال درست: ۱۴۰۳/۱۲/۱۰"
        : "زمان جلسه معتبر نیست."
    };
  }

  if (startsAt.date.getTime() >= endsAt.date.getTime()) {
    return {
      ok: false,
      error: "زمان شروع باید قبل از زمان پایان باشد."
    };
  }

  return {
    ok: true,
    startsAt: startsAt.date,
    endsAt: endsAt.date
  };
}

function readCreateSessionError(message: string): string {
  const lowerMessage = message.toLowerCase();

  if (
    lowerMessage.includes("relationship already has a session") ||
    lowerMessage.includes("same relationship")
  ) {
    return "برای این ورزشکار در همین رابطه، جلسه هم‌زمان دیگری ثبت شده است.";
  }

  if (
    lowerMessage.includes("relationship") ||
    lowerMessage.includes("connection") ||
    lowerMessage.includes("access") ||
    lowerMessage.includes("renewal")
  ) {
    return "برای این رابطه امکان ساخت جلسه فعال نیست. وضعیت دسترسی یا تمدید را بررسی کن.";
  }

  if (
    lowerMessage.includes("unauthorized") ||
    lowerMessage.includes("token") ||
    lowerMessage.includes("auth")
  ) {
    return "برای ساخت جلسه دوباره وارد حساب شو.";
  }

  return "ساخت جلسه انجام نشد. دوباره تلاش کن.";
}

function isAthleteOverlapError(message: string): boolean {
  const lowerMessage = message.toLowerCase();

  return (
    message.includes("ATHLETE_HAS_OVERLAPPING_SESSION") ||
    lowerMessage.includes("athlete already has another session")
  );
}

