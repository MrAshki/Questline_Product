"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { RequireRole } from "../../../../components/auth";
import { CoachAppShell } from "../../../../components/shells";
import {
  Button,
  Card,
  ErrorState,
  Input,
  LoadingSkeleton,
  LockedState,
  PageHeader,
  Textarea,
  Toast
} from "../../../../components/ui";
import {
  createCoachQuest,
  getCoachAthlete,
  getCoachVerificationStatus,
  getSportDisciplines,
  type CoachAthleteConnection,
  type CoachQuestVisibility,
  type CoachVerificationStatusResponse,
  type CreateCoachQuestPayload,
  type SportDisciplineOption
} from "../../../../lib/auth-client";
import { parsePersianDateTime } from "../../../../lib/persian-date";

type FormState = {
  visibility: CoachQuestVisibility;
  athletePhone: string;
  title: string;
  sportDisciplineId: string;
  summary: string;
  description: string;
  locationText: string;
  startsAtDate: string;
  startsAtTime: string;
  endsAtDate: string;
  endsAtTime: string;
  capacity: string;
  plannedSessionCount: string;
  priceAmount: string;
  currencyCode: string;
};

const initialForm: FormState = {
  visibility: "PRIVATE",
  athletePhone: "",
  title: "",
  sportDisciplineId: "",
  summary: "",
  description: "",
  locationText: "",
  startsAtDate: "",
  startsAtTime: "",
  endsAtDate: "",
  endsAtTime: "",
  capacity: "1",
  plannedSessionCount: "1",
  priceAmount: "",
  currencyCode: "IRR"
};

export default function NewCoachQuestPage() {
  return (
    <CoachAppShell maxWidth="mobile" title="کوئست‌ساز">
      <RequireRole allowedRoles={["COACH"]}>
        {({ accessToken }) => <NewCoachQuestContent accessToken={accessToken} />}
      </RequireRole>
    </CoachAppShell>
  );
}

function NewCoachQuestContent({ accessToken }: { accessToken: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedType = searchParams.get("type");
  const relationshipId = searchParams.get("relationshipId");
  const [verification, setVerification] =
    useState<CoachVerificationStatusResponse | null>(null);
  const [disciplines, setDisciplines] = useState<SportDisciplineOption[]>([]);
  const [relationship, setRelationship] =
    useState<CoachAthleteConnection | null>(null);
  const [form, setForm] = useState<FormState>({
    ...initialForm,
    visibility: requestedType === "public" ? "PUBLIC" : "PRIVATE",
    capacity: requestedType === "public" ? "" : "1"
  });
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function loadPage() {
    setIsLoading(true);
    setError("");

    try {
      const verificationResult = await getCoachVerificationStatus(accessToken);
      setVerification(verificationResult);

      if (verificationResult.verification.status !== "APPROVED") {
        setDisciplines([]);
        setRelationship(null);
        return;
      }

      const [disciplinesResult, relationshipResult] = await Promise.all([
        getSportDisciplines(),
        relationshipId ? getCoachAthlete(accessToken, relationshipId) : null
      ]);
      const approvedDisciplineIds = new Set(
        verificationResult.selectedDisciplines
          .filter((discipline) => discipline.status === "APPROVED")
          .map((discipline) => discipline.sportDisciplineId)
      );
      const approvedDisciplines = disciplinesResult.sportDisciplines.filter(
        (discipline) => approvedDisciplineIds.has(discipline.id)
      );

      setDisciplines(approvedDisciplines);
      setRelationship(relationshipResult);

      if (relationshipResult) {
        setForm((current) => ({
          ...current,
          visibility: "PRIVATE",
          athletePhone: relationshipResult.phone,
          sportDisciplineId: relationshipResult.sportDiscipline.id,
          capacity: "1"
        }));
      }
    } catch (pageError) {
      setError(
        pageError instanceof Error
          ? readFriendlyError(pageError.message)
          : "اطلاعات ساخت کوئست دریافت نشد."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadPage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, relationshipId]);

  function updateForm(field: keyof FormState, value: string) {
    setForm((current) => {
      if (field === "visibility") {
        const visibility = value as CoachQuestVisibility;

        return {
          ...current,
          visibility,
          capacity:
            visibility === "PRIVATE" && !current.capacity ? "1" : current.capacity
        };
      }

      return { ...current, [field]: value };
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const payloadResult = buildPayload(form);

    if (!payloadResult.ok) {
      setFormError(payloadResult.error);
      return;
    }

    setIsSubmitting(true);
    setFormError("");

    try {
      const quest = await createCoachQuest(accessToken, payloadResult.payload);
      const suffix = relationship?.phone
        ? `?prefillPhone=${encodeURIComponent(relationship.phone)}`
        : "";

      router.push(`/coach/quests/${quest.id}${suffix}`);
    } catch (createError) {
      setFormError(
        createError instanceof Error
          ? readCreateError(createError.message)
          : "ساخت کوئست انجام نشد."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const isApproved = verification?.verification.status === "APPROVED";

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        kicker="کوئست‌ساز"
        title="کوئست جدید"
        description="نوع کوئست را انتخاب کن و اطلاعات پایه را ثبت کن."
        action={
          <Link className="text-ql-body font-medium text-secondary" href="/coach/quests">
            بازگشت
          </Link>
        }
      />

      {isLoading ? (
        <div className="grid gap-3">
          <LoadingSkeleton />
          <LoadingSkeleton className="h-56 w-full" />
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

      {!isLoading && !error && isApproved ? (
        <CreateQuestForm
          disciplines={disciplines}
          form={form}
          formError={formError}
          isRelationshipPrefill={Boolean(relationship)}
          isSubmitting={isSubmitting}
          relationship={relationship}
          onChange={updateForm}
          onSubmit={handleSubmit}
        />
      ) : null}
    </div>
  );
}

function CreateQuestForm({
  disciplines,
  form,
  formError,
  isRelationshipPrefill,
  isSubmitting,
  onChange,
  onSubmit,
  relationship
}: {
  disciplines: SportDisciplineOption[];
  form: FormState;
  formError: string;
  isRelationshipPrefill: boolean;
  isSubmitting: boolean;
  onChange: (field: keyof FormState, value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  relationship: CoachAthleteConnection | null;
}) {
  return (
    <form className="grid gap-4" onSubmit={onSubmit}>
      <Card>
        <p className="text-ql-card-title text-foreground">نوع کوئست</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <TypeButton
            active={form.visibility === "PUBLIC"}
            disabled={isRelationshipPrefill}
            label="کوئست عمومی"
            onClick={() => onChange("visibility", "PUBLIC")}
          />
          <TypeButton
            active={form.visibility === "PRIVATE"}
            label="کوئست خصوصی"
            onClick={() => onChange("visibility", "PRIVATE")}
          />
        </div>
        {relationship ? (
          <p className="mt-3 rounded-control border border-accent/20 bg-accent/5 px-3 py-2 text-ql-body text-secondary">
            این کوئست برای {relationship.localDisplayName} آماده می‌شود. بعد از
            ساخت، شماره ورزشکار برای افزودن شرکت‌کننده آماده است.
          </p>
        ) : null}
      </Card>

      <Card>
        <div className="grid gap-3">
          {formError ? (
            <Toast description={formError} title="خطا" tone="danger" />
          ) : null}

          <Field label="عنوان کوئست">
            <Input
              maxLength={120}
              value={form.title}
              onChange={(event) => onChange("title", event.target.value)}
            />
          </Field>

          <Field label="رشته ورزشی">
            <select
              className="min-h-control w-full rounded-control border border-border bg-surface-soft px-3 text-right text-ql-body text-foreground outline-none"
              value={form.sportDisciplineId}
              onChange={(event) =>
                onChange("sportDisciplineId", event.target.value)
              }
            >
              <option value="">انتخاب رشته</option>
              {disciplines.map((discipline) => (
                <option key={discipline.id} value={discipline.id}>
                  {discipline.nameFa}
                </option>
              ))}
            </select>
          </Field>

          {form.visibility === "PRIVATE" ? (
            <Field label="شماره موبایل ورزشکار">
              <Input
                dir="ltr"
                inputMode="tel"
                placeholder="09xxxxxxxxx"
                value={form.athletePhone}
                onChange={(event) => onChange("athletePhone", event.target.value)}
              />
            </Field>
          ) : null}

          <Field label="خلاصه">
            <Input
              maxLength={280}
              value={form.summary}
              onChange={(event) => onChange("summary", event.target.value)}
            />
          </Field>

          <Field label="جزئیات">
            <Textarea
              maxLength={4000}
              value={form.description}
              onChange={(event) => onChange("description", event.target.value)}
            />
          </Field>

          <Field label="محل برگزاری">
            <Input
              maxLength={300}
              value={form.locationText}
              onChange={(event) => onChange("locationText", event.target.value)}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field helper="مثال: ۱۴۰۳/۱۲/۱۰" label="تاریخ شروع">
              <Input
                dir="ltr"
                inputMode="numeric"
                value={form.startsAtDate}
                onChange={(event) => onChange("startsAtDate", event.target.value)}
              />
            </Field>
            <Field label="ساعت شروع">
              <Input
                dir="ltr"
                type="time"
                value={form.startsAtTime}
                onChange={(event) => onChange("startsAtTime", event.target.value)}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field helper="مثال: ۱۴۰۳/۱۲/۲۰" label="تاریخ پایان">
              <Input
                dir="ltr"
                inputMode="numeric"
                value={form.endsAtDate}
                onChange={(event) => onChange("endsAtDate", event.target.value)}
              />
            </Field>
            <Field label="ساعت پایان">
              <Input
                dir="ltr"
                type="time"
                value={form.endsAtTime}
                onChange={(event) => onChange("endsAtTime", event.target.value)}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="ظرفیت">
              <Input
                dir="ltr"
                inputMode="numeric"
                value={form.capacity}
                onChange={(event) => onChange("capacity", event.target.value)}
              />
            </Field>
            <Field label="ارز">
              <Input
                dir="ltr"
                maxLength={3}
                value={form.currencyCode}
                onChange={(event) =>
                  onChange("currencyCode", event.target.value.toUpperCase())
                }
              />
            </Field>
          </div>

          <Field label="تعداد جلسه‌های این کوئست">
            <Input
              dir="ltr"
              inputMode="numeric"
              value={form.plannedSessionCount}
              onChange={(event) =>
                onChange("plannedSessionCount", event.target.value)
              }
            />
          </Field>

          <Field label="قیمت">
            <Input
              dir="ltr"
              inputMode="numeric"
              placeholder="برای رایگان خالی بگذار"
              value={form.priceAmount}
              onChange={(event) => onChange("priceAmount", event.target.value)}
            />
          </Field>

          <Button disabled={isSubmitting} type="submit">
            {isSubmitting ? "در حال ساخت..." : "ساخت کوئست"}
          </Button>
        </div>
      </Card>
    </form>
  );
}

function TypeButton({
  active,
  disabled,
  label,
  onClick
}: {
  active: boolean;
  disabled?: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      className={[
        "min-h-14 rounded-control border px-3 text-ql-body font-semibold shadow-soft transition-colors disabled:cursor-not-allowed disabled:opacity-60",
        active
          ? "border-action bg-action text-white"
          : "border-border bg-white text-secondary"
      ].join(" ")}
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      {label}
    </button>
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
          : "برای ساخت کوئست، حساب مربی باید تایید شده باشد."
      }
      title="کوئست‌ساز پس از تایید مربی فعال می‌شود."
    />
  );
}

function buildPayload(form: FormState):
  | { ok: true; payload: CreateCoachQuestPayload }
  | { ok: false; error: string } {
  if (!form.title.trim()) {
    return { ok: false, error: "عنوان کوئست لازم است." };
  }

  if (!form.sportDisciplineId) {
    return { ok: false, error: "انتخاب رشته ورزشی لازم است." };
  }

  if (form.visibility === "PRIVATE" && !form.athletePhone.trim()) {
    return {
      ok: false,
      error: "برای کوئست اختصاصی، شماره موبایل ورزشکار الزامی است."
    };
  }

  if (
    form.visibility === "PRIVATE" &&
    !/^\+?\d{10,15}$/.test(form.athletePhone.trim())
  ) {
    return { ok: false, error: "شماره موبایل ورزشکار معتبر نیست." };
  }

  if (!form.summary.trim() && !form.description.trim()) {
    return { ok: false, error: "خلاصه یا جزئیات کوئست لازم است." };
  }

  const startsAt = parseOptionalPersianDateTime(
    form.startsAtDate,
    form.startsAtTime,
    "شروع"
  );

  if (!startsAt.ok) {
    return startsAt;
  }

  const endsAt = parseOptionalPersianDateTime(
    form.endsAtDate,
    form.endsAtTime,
    "پایان"
  );

  if (!endsAt.ok) {
    return endsAt;
  }

  if (
    startsAt.value &&
    endsAt.value &&
    startsAt.value.getTime() >= endsAt.value.getTime()
  ) {
    return { ok: false, error: "زمان شروع باید قبل از زمان پایان باشد." };
  }

  if (form.capacity.trim() && !/^\d+$/.test(form.capacity.trim())) {
    return { ok: false, error: "ظرفیت باید عدد مثبت باشد." };
  }

  const capacity = form.capacity.trim() ? Number(form.capacity.trim()) : undefined;

  if (capacity !== undefined && capacity < 1) {
    return { ok: false, error: "ظرفیت باید حداقل ۱ باشد." };
  }

  if (!form.plannedSessionCount.trim()) {
    return { ok: false, error: "تعداد جلسه‌های این کوئست لازم است." };
  }

  if (!/^\d+$/.test(form.plannedSessionCount.trim())) {
    return { ok: false, error: "تعداد جلسه‌های این کوئست باید عدد صحیح باشد." };
  }

  const plannedSessionCount = Number(form.plannedSessionCount.trim());

  if (plannedSessionCount < 1) {
    return { ok: false, error: "تعداد جلسه‌های این کوئست باید حداقل ۱ باشد." };
  }

  if (plannedSessionCount > 100) {
    return { ok: false, error: "تعداد جلسه‌های این کوئست حداکثر ۱۰۰ است." };
  }

  if (form.priceAmount.trim() && !/^\d+$/.test(form.priceAmount.trim())) {
    return { ok: false, error: "قیمت باید عدد باشد." };
  }

  if (!/^[A-Z]{3}$/.test(form.currencyCode)) {
    return { ok: false, error: "کد ارز باید سه حرف انگلیسی باشد." };
  }

  return {
    ok: true,
    payload: {
      title: form.title.trim(),
      sportDisciplineId: form.sportDisciplineId,
      visibility: form.visibility,
      athletePhone:
        form.visibility === "PRIVATE" ? form.athletePhone.trim() : undefined,
      summary: form.summary.trim() || null,
      description: form.description.trim() || null,
      locationText: form.locationText.trim() || null,
      startsAt: startsAt.value?.toISOString() ?? null,
      endsAt: endsAt.value?.toISOString() ?? null,
      capacity:
        capacity ??
        (form.visibility === "PRIVATE" ? 1 : undefined),
      plannedSessionCount,
      priceAmount: form.priceAmount.trim() || null,
      currencyCode: form.currencyCode
    }
  };
}

function parseOptionalPersianDateTime(
  dateInput: string,
  timeInput: string,
  label: string
): { ok: true; value: Date | null } | { ok: false; error: string } {
  if (!dateInput.trim() && !timeInput.trim()) {
    return { ok: true, value: null };
  }

  if (!dateInput.trim() || !timeInput.trim()) {
    return { ok: false, error: `تاریخ و ساعت ${label} باید کامل باشد.` };
  }

  const result = parsePersianDateTime(dateInput, timeInput);

  if (!result.ok) {
    return {
      ok: false,
      error:
        result.error === "INVALID_DATE"
          ? `تاریخ ${label} معتبر نیست.`
          : `ساعت ${label} معتبر نیست.`
    };
  }

  return { ok: true, value: result.date };
}

function readCreateError(message: string) {
  if (message.includes("discipline")) {
    return "برای این رشته هنوز تایید مربی ثبت نشده است.";
  }

  if (message.includes("capacity")) {
    return "ظرفیت کوئست معتبر نیست.";
  }

  if (message.includes("date") || message.includes("startsAt")) {
    return "بازه زمانی کوئست معتبر نیست.";
  }

  return "ساخت کوئست انجام نشد. دوباره تلاش کن.";
}

function readFriendlyError(message: string) {
  if (message.includes("Unauthorized")) {
    return "برای ساخت کوئست دوباره وارد حساب شو.";
  }

  if (message.includes("not found")) {
    return "رابطه انتخاب‌شده پیدا نشد یا به این حساب تعلق ندارد.";
  }

  return "اطلاعات ساخت کوئست دریافت نشد.";
}
