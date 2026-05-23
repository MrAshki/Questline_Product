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
import {
  getJalaliMonthLength,
  parsePersianDateTime
} from "../../../../lib/persian-date";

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
          capacity: visibility === "PRIVATE" ? "1" : current.capacity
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
            <DatePickerField
              label="تاریخ شروع"
              value={form.startsAtDate}
              onChange={(value) => onChange("startsAtDate", value)}
            />
            <DatePickerField
              label="تاریخ پایان"
              value={form.endsAtDate}
              onChange={(value) => onChange("endsAtDate", value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="ساعت شروع">
              <Input
                className="text-center"
                dir="ltr"
                type="time"
                value={form.startsAtTime}
                onChange={(event) => onChange("startsAtTime", event.target.value)}
              />
            </Field>
            <Field label="ساعت پایان">
              <Input
                className="text-center"
                dir="ltr"
                type="time"
                value={form.endsAtTime}
                onChange={(event) => onChange("endsAtTime", event.target.value)}
              />
            </Field>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(4.75rem,0.85fr)] items-start gap-2">
            <StepperField
              disabled={form.visibility === "PRIVATE"}
              helper={
                form.visibility === "PRIVATE"
                  ? "کوئست اختصاصی فقط برای یک ورزشکار ساخته می‌شود."
                  : undefined
              }
              label="ظرفیت"
              min={1}
              value={form.capacity}
              onChange={(value) => onChange("capacity", value)}
            />
            <StepperField
              label="تعداد جلسات"
              min={1}
              value={form.plannedSessionCount}
              onChange={(value) => onChange("plannedSessionCount", value)}
            />
            <CompactField label="ارز">
              <select
                className="h-11 w-full rounded-control border border-border bg-surface-soft px-1.5 text-center text-ql-meta font-semibold text-foreground outline-none"
                value={form.currencyCode}
                onChange={(event) => onChange("currencyCode", event.target.value)}
              >
                <option value="IRR">تومان / IRR</option>
                <option value="USD">USDT</option>
                <option value="QPC">QP</option>
              </select>
            </CompactField>
          </div>

          <Field label="قیمت">
            <Input
              dir="ltr"
              inputMode="numeric"
              placeholder="برای رایگان خالی بگذار"
              value={form.priceAmount}
              onChange={(event) => onChange("priceAmount", event.target.value)}
            />
            {form.currencyCode === "IRR" && form.priceAmount.trim() ? (
              <span className="text-ql-meta text-muted">
                {readPersianTomanPrice(form.priceAmount)}
              </span>
            ) : null}
          </Field>

          <Button disabled={isSubmitting} type="submit">
            {isSubmitting ? "در حال ساخت..." : "ساخت کوئست"}
          </Button>
        </div>
      </Card>
    </form>
  );
}

function DatePickerField({
  label,
  onChange,
  value
}: {
  label: string;
  onChange: (value: string) => void;
  value: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [calendarView, setCalendarView] = useState(() =>
    readJalaliCalendarParts(value)
  );

  return (
    <label className="grid gap-2">
      <span className="text-ql-body font-medium text-foreground">{label}</span>
      <div className="relative">
        <Input
          className="pr-12 text-right"
          dir="ltr"
          inputMode="numeric"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        <button
          aria-label={label}
          className="absolute right-3 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-control text-action transition-colors hover:bg-action/10"
          onClick={() => {
            setCalendarView(readJalaliCalendarParts(value));
            setIsOpen((current) => !current);
          }}
          type="button"
        >
          <CalendarIcon />
        </button>
        {isOpen ? (
          <JalaliCalendarPopover
            minDateParts={readTodayJalaliParts()}
            month={calendarView.month}
            year={calendarView.year}
            onMonthChange={(month) =>
              setCalendarView((current) => ({ ...current, month }))
            }
            onSelectDay={(day) => {
              onChange(
                formatJalaliDateInput(calendarView.year, calendarView.month, day)
              );
              setIsOpen(false);
            }}
            onYearChange={(year) =>
              setCalendarView((current) => ({ ...current, year }))
            }
          />
        ) : null}
      </div>
    </label>
  );
}

function StepperField({
  disabled,
  helper,
  label,
  min,
  onChange,
  value
}: {
  disabled?: boolean;
  helper?: string;
  label: string;
  min: number;
  onChange: (value: string) => void;
  value: string;
}) {
  function step(delta: number) {
    const current = Number(value);
    const next = Number.isFinite(current) && current >= min
      ? current + delta
      : min;

    onChange(String(Math.max(min, next)));
  }

  return (
    <label className="grid gap-2">
      <span className="h-5 truncate text-center text-ql-meta font-semibold leading-5 text-foreground">
        {label}
      </span>
      <div className="grid h-11 grid-cols-[1.75rem_1fr_1.75rem] overflow-hidden rounded-control border border-border bg-surface-soft has-[:disabled]:opacity-70">
        <button
          className="grid place-items-center border-l border-border text-ql-body font-bold text-action disabled:cursor-not-allowed disabled:text-muted"
          disabled={disabled}
          onClick={() => step(1)}
          type="button"
        >
          +
        </button>
        <input
          className="min-w-0 bg-transparent px-1 text-center text-ql-body text-foreground outline-none disabled:cursor-not-allowed"
          disabled={disabled}
          dir="ltr"
          inputMode="numeric"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        <button
          className="grid place-items-center border-r border-border text-ql-body font-bold text-action disabled:cursor-not-allowed disabled:text-muted"
          disabled={disabled}
          onClick={() => step(-1)}
          type="button"
        >
          -
        </button>
      </div>
      {helper ? <span className="text-ql-meta text-muted">{helper}</span> : null}
    </label>
  );
}

function CompactField({
  children,
  label
}: {
  children: ReactNode;
  label: string;
}) {
  return (
    <label className="grid gap-2">
      <span className="h-5 truncate text-center text-ql-meta font-semibold leading-5 text-foreground">
        {label}
      </span>
      {children}
    </label>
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

const persianMonthNames = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند"
];

function CalendarIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      viewBox="0 0 24 24"
    >
      <rect height="18" rx="2" width="18" x="3" y="4" />
      <path d="M16 2v4" />
      <path d="M8 2v4" />
      <path d="M3 10h18" />
      <path d="M8 14h.01" />
      <path d="M12 14h.01" />
      <path d="M16 14h.01" />
      <path d="M8 18h.01" />
      <path d="M12 18h.01" />
    </svg>
  );
}

function JalaliCalendarPopover({
  minDateParts,
  month,
  onMonthChange,
  onSelectDay,
  onYearChange,
  year
}: {
  minDateParts?: { day: number; month: number; year: number };
  month: number;
  onMonthChange: (month: number) => void;
  onSelectDay: (day: number) => void;
  onYearChange: (year: number) => void;
  year: number;
}) {
  const yearOptions = Array.from({ length: 7 }, (_, index) => year - 3 + index);
  const days = Array.from(
    { length: getJalaliMonthLength(year, month) },
    (_, index) => index + 1
  );

  return (
    <div
      className="absolute left-0 right-0 top-[calc(100%+8px)] z-20 rounded-card border border-border bg-surface p-3 shadow-surface"
      onClick={(event) => event.stopPropagation()}
    >
      <div className="grid grid-cols-2 gap-2">
        <select
          className="min-h-10 rounded-control border border-border bg-surface px-2 text-center text-ql-meta text-foreground"
          value={year}
          onChange={(event) => onYearChange(Number(event.target.value))}
        >
          {yearOptions.map((optionYear) => (
            <option key={optionYear} value={optionYear}>
              {toPersianNumber(optionYear)}
            </option>
          ))}
        </select>
        <select
          className="min-h-10 rounded-control border border-border bg-surface px-2 text-center text-ql-meta text-foreground"
          value={month}
          onChange={(event) => onMonthChange(Number(event.target.value))}
        >
          {persianMonthNames.map((monthName, index) => (
            <option key={monthName} value={index + 1}>
              {monthName}
            </option>
          ))}
        </select>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1">
        {days.map((day) => {
          const isDisabled =
            minDateParts !== undefined &&
            compareJalaliParts({ day, month, year }, minDateParts) < 0;

          return (
            <button
              className="grid min-h-9 place-items-center rounded-control text-ql-meta font-medium text-foreground transition-colors hover:bg-action/10 hover:text-action disabled:cursor-not-allowed disabled:text-muted disabled:hover:bg-transparent disabled:hover:text-muted"
              disabled={isDisabled}
              key={day}
              onClick={() => onSelectDay(day)}
              type="button"
            >
              {toPersianNumber(day)}
            </button>
          );
        })}
      </div>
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

  if (startsAt.value && isDateBeforeToday(startsAt.value)) {
    return { ok: false, error: "تاریخ شروع نمی‌تواند در گذشته باشد." };
  }

  if (endsAt.value && isDateBeforeToday(endsAt.value)) {
    return { ok: false, error: "تاریخ پایان نمی‌تواند در گذشته باشد." };
  }

  if (
    startsAt.value &&
    endsAt.value &&
    startOfLocalDay(endsAt.value).getTime() <
      startOfLocalDay(startsAt.value).getTime()
  ) {
    return { ok: false, error: "تاریخ پایان نمی‌تواند قبل از تاریخ شروع باشد." };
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
        form.visibility === "PRIVATE" ? 1 : capacity,
      plannedSessionCount,
      priceAmount: form.priceAmount.trim() || null,
      currencyCode: form.currencyCode
    }
  };
}

function readJalaliCalendarParts(value: string) {
  const parsed = parseJalaliDateInput(value);

  if (parsed) {
    return parsed;
  }

  return readTodayJalaliParts();
}

function compareJalaliParts(
  first: { day: number; month: number; year: number },
  second: { day: number; month: number; year: number }
) {
  if (first.year !== second.year) {
    return first.year - second.year;
  }

  if (first.month !== second.month) {
    return first.month - second.month;
  }

  return first.day - second.day;
}

function parseJalaliDateInput(value: string) {
  const normalized = normalizeNumericText(value)
    .replace(/[.\-\s]+/g, "/")
    .replace(/\/+/g, "/")
    .trim();
  const parts = normalized
    .split("/")
    .map((part) => Number(part))
    .filter((part) => Number.isFinite(part));

  if (parts.length < 3) {
    return null;
  }

  const [first, second, third] = parts;
  const year = first >= 1200 ? first : third;
  const month = first >= 1200 ? second : second;
  const day = first >= 1200 ? third : first;

  if (
    year < 1200 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > getJalaliMonthLength(year, month)
  ) {
    return null;
  }

  return { day, month, year };
}

function readTodayJalaliParts() {
  const parts = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    day: "numeric",
    month: "numeric",
    year: "numeric"
  }).formatToParts(new Date());
  const year = Number(normalizeNumericText(readDatePart(parts, "year")));
  const month = Number(normalizeNumericText(readDatePart(parts, "month")));
  const day = Number(normalizeNumericText(readDatePart(parts, "day")));

  return { day, month, year };
}

function readDatePart(
  parts: Intl.DateTimeFormatPart[],
  type: string
) {
  return parts.find((part) => part.type === type)?.value ?? "";
}

function normalizeNumericText(value: string) {
  return value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}

function formatJalaliDateInput(year: number, month: number, day: number) {
  return `${year}/${String(month).padStart(2, "0")}/${String(day).padStart(2, "0")}`;
}

function isDateBeforeToday(value: Date) {
  return startOfLocalDay(value).getTime() < startOfLocalDay(new Date()).getTime();
}

function startOfLocalDay(value: Date) {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate());
}

function toPersianNumber(value: number) {
  return new Intl.NumberFormat("fa-IR", {
    maximumFractionDigits: 0
  }).format(value);
}

function readPersianTomanPrice(value: string) {
  const normalized = normalizeNumericText(value).replace(/[,\s]/g, "");

  if (!/^\d+$/.test(normalized)) {
    return "";
  }

  const amount = Number(normalized);

  if (!Number.isSafeInteger(amount) || amount <= 0) {
    return "";
  }

  return `${numberToPersianWords(amount)} تومان`;
}

function numberToPersianWords(value: number): string {
  if (value === 0) {
    return "صفر";
  }

  const scales = ["", "هزار", "میلیون", "میلیارد", "هزار میلیارد"];
  const parts: string[] = [];
  let remaining = value;
  let scaleIndex = 0;

  while (remaining > 0 && scaleIndex < scales.length) {
    const chunk = remaining % 1000;

    if (chunk) {
      const chunkText = readThreeDigitPersianWords(chunk);
      const scale = scales[scaleIndex];
      parts.unshift(scale ? `${chunkText} ${scale}` : chunkText);
    }

    remaining = Math.floor(remaining / 1000);
    scaleIndex += 1;
  }

  return parts.join(" و ");
}

function readThreeDigitPersianWords(value: number) {
  const ones = [
    "",
    "یک",
    "دو",
    "سه",
    "چهار",
    "پنج",
    "شش",
    "هفت",
    "هشت",
    "نه"
  ];
  const teens = [
    "ده",
    "یازده",
    "دوازده",
    "سیزده",
    "چهارده",
    "پانزده",
    "شانزده",
    "هفده",
    "هجده",
    "نوزده"
  ];
  const tens = [
    "",
    "",
    "بیست",
    "سی",
    "چهل",
    "پنجاه",
    "شصت",
    "هفتاد",
    "هشتاد",
    "نود"
  ];
  const hundreds = [
    "",
    "صد",
    "دویست",
    "سیصد",
    "چهارصد",
    "پانصد",
    "ششصد",
    "هفتصد",
    "هشتصد",
    "نهصد"
  ];
  const parts: string[] = [];
  const hundred = Math.floor(value / 100);
  const rest = value % 100;

  if (hundred) {
    parts.push(hundreds[hundred]);
  }

  if (rest >= 10 && rest < 20) {
    parts.push(teens[rest - 10]);
  } else {
    const ten = Math.floor(rest / 10);
    const one = rest % 10;

    if (ten) {
      parts.push(tens[ten]);
    }

    if (one) {
      parts.push(ones[one]);
    }
  }

  return parts.join(" و ");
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
