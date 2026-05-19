"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { RequireRole } from "../../../../../components/auth";
import { AuthShell } from "../../../../../components/shells";
import {
  Badge,
  Button,
  Card,
  ErrorState,
  Input,
  LoadingSkeleton,
  PageHeader,
  Textarea,
  Toast
} from "../../../../../components/ui";
import {
  getAthleteRelationshipSetup,
  submitAthleteRelationshipSetup,
  type AthleteRelationshipExperienceLevel,
  type AthleteRelationshipSetup
} from "../../../../../lib/auth-client";

type FormState = {
  goal: string;
  experienceLevel: AthleteRelationshipExperienceLevel;
  limitations: string;
  notes: string;
};

const initialForm: FormState = {
  goal: "",
  experienceLevel: "BEGINNER",
  limitations: "",
  notes: ""
};

const experienceLabels: Record<AthleteRelationshipExperienceLevel, string> = {
  BEGINNER: "مبتدی",
  INTERMEDIATE: "متوسط",
  ADVANCED: "حرفه‌ای"
};

export default function AthleteRelationshipSetupPage() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;

  return (
    <AuthShell className="max-w-3xl">
      <RequireRole allowedRoles={["ATHLETE"]}>
        {({ accessToken }) => (
          <RelationshipSetupContent accessToken={accessToken} id={id} />
        )}
      </RequireRole>
    </AuthShell>
  );
}

function RelationshipSetupContent({
  accessToken,
  id
}: {
  accessToken: string;
  id: string;
}) {
  const [setup, setSetup] = useState<AthleteRelationshipSetup | null>(null);
  const [form, setForm] = useState<FormState>(initialForm);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function loadSetup() {
    setIsLoading(true);
    setError("");

    try {
      const result = await getAthleteRelationshipSetup(accessToken, id);
      setSetup(result);

      if (result.setupData) {
        setForm({
          goal: result.setupData.goal,
          experienceLevel: result.setupData.experienceLevel,
          limitations: result.setupData.limitations ?? "",
          notes: result.setupData.notes ?? ""
        });
      }
    } catch (setupError) {
      setError(
        setupError instanceof Error
          ? setupError.message
          : "اطلاعات رابطه دریافت نشد."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadSetup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, id]);

  function updateForm(field: keyof FormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.goal.trim()) {
      setFormError("هدف تمرینی لازم است.");
      return;
    }

    if (
      form.goal.length > 500 ||
      form.limitations.length > 500 ||
      form.notes.length > 500
    ) {
      setFormError("هر متن حداکثر ۵۰۰ کاراکتر است.");
      return;
    }

    setIsSubmitting(true);
    setFormError("");
    setSuccess("");
    setError("");

    try {
      const result = await submitAthleteRelationshipSetup(accessToken, id, {
        goal: form.goal.trim(),
        experienceLevel: form.experienceLevel,
        limitations: form.limitations.trim() || undefined,
        notes: form.notes.trim() || undefined
      });
      setSetup(result);
      setSuccess("اطلاعات دریافت شد. ذخیره دائمی این مرحله بعداً فعال می‌شود و فعال‌سازی رابطه در مرحله بعد انجام می‌شود.");
    } catch (submitError) {
      setFormError(
        submitError instanceof Error
          ? submitError.message
          : "ثبت اطلاعات انجام نشد."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const coachName =
    setup?.coach.publicName || setup?.coach.displayName || "مربی QuestLine";

  return (
    <div className="flex flex-1 flex-col gap-section py-4" dir="rtl">
      <PageHeader
        kicker="تکمیل اطلاعات"
        title="آماده‌سازی رابطه تمرینی"
        description="این مرحله برای آماده‌سازی رابطه تمرینی است. رابطه هنوز فعال نیست."
        action={
          <Link className="text-ql-body font-medium text-secondary" href="/athlete/invites">
            دعوت‌ها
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
          action={<Button onClick={() => void loadSetup()}>تلاش دوباره</Button>}
          description={error}
          title="خطا"
        />
      ) : null}

      {!isLoading && !error && setup ? (
        <>
          <Card>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-ql-card-title text-foreground">
                  {coachName}
                </p>
                <p className="mt-1 text-ql-body text-secondary">
                  {setup.sportDiscipline.nameFa}
                </p>
                {setup.localDisplayName ? (
                  <p className="mt-2 text-ql-meta text-muted">
                    نام ثبت‌شده نزد مربی: {setup.localDisplayName}
                  </p>
                ) : null}
              </div>
              <Badge tone="warning">در انتظار تکمیل اطلاعات</Badge>
            </div>
          </Card>

          {success ? (
            <Toast description={success} title="دریافت شد" tone="success" />
          ) : null}

          <Card>
            <form className="grid gap-3" onSubmit={handleSubmit}>
              {formError ? (
                <Toast description={formError} title="خطا" tone="danger" />
              ) : null}

              <Field label="هدف تمرینی">
                <Input
                  maxLength={500}
                  required
                  value={form.goal}
                  onChange={(event) => updateForm("goal", event.target.value)}
                />
              </Field>

              <Field label="سطح تجربه">
                <select
                  className="min-h-control w-full rounded-control border border-border bg-surface-soft px-3 text-right text-ql-body text-foreground outline-none"
                  value={form.experienceLevel}
                  onChange={(event) =>
                    updateForm(
                      "experienceLevel",
                      event.target.value as AthleteRelationshipExperienceLevel
                    )
                  }
                >
                  {Object.entries(experienceLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="محدودیت یا آسیب‌دیدگی احتمالی">
                <Textarea
                  maxLength={500}
                  value={form.limitations}
                  onChange={(event) =>
                    updateForm("limitations", event.target.value)
                  }
                />
                <span className="text-ql-meta text-muted">
                  {form.limitations.length}/500
                </span>
              </Field>

              <Field label="توضیحات اضافه">
                <Textarea
                  maxLength={500}
                  value={form.notes}
                  onChange={(event) => updateForm("notes", event.target.value)}
                />
                <span className="text-ql-meta text-muted">
                  {form.notes.length}/500
                </span>
              </Field>

              <Button disabled={isSubmitting} type="submit">
                {isSubmitting ? "در حال ثبت..." : "ثبت اطلاعات"}
              </Button>
            </form>
          </Card>
        </>
      ) : null}
    </div>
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

