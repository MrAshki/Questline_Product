"use client";

import { useEffect, useMemo, useState } from "react";
import { RequireRole } from "../../../components/auth";
import { AuthShell } from "../../../components/shells";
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
} from "../../../components/ui";
import {
  getCoachVerificationStatus,
  submitCoachVerification,
  type CoachVerificationDocumentType,
  type CoachVerificationStatusResponse,
  type SubmitCoachVerificationPayload
} from "../../../lib/auth-client";

type StepId =
  | "identity"
  | "address"
  | "disciplines"
  | "documents"
  | "bank"
  | "review";

type FormState = {
  legalFirstName: string;
  legalLastName: string;
  nationalId: string;
  phone: string;
  address: string;
  shebaNumber: string;
};

type DocumentDraft = {
  id: string;
  type: CoachVerificationDocumentType;
  storageKey: string;
  fileName: string;
  mimeType: string;
  sportDisciplineCode: string;
};

type DisciplineOption = {
  code: string;
  label: string;
  id: string;
};

const copy = {
  kicker: "تایید مربی",
  title: "تکمیل اطلاعات مربی",
  description: "اطلاعات لازم برای بررسی اولیه حساب مربی را وارد کن.",
  loading: "در حال دریافت وضعیت...",
  errorTitle: "خطا",
  retry: "تلاش دوباره",
  submit: "ارسال برای بررسی",
  submitting: "در حال ارسال...",
  pendingTitle: "در انتظار بررسی",
  pendingText: "درخواست تو ثبت شده و باید توسط ادمین بررسی شود.",
  approvedTitle: "تایید شد",
  approvedText: "حساب مربی تایید شده است. داشبورد مربی در مرحله بعدی فعال می‌شود.",
  needsInfoTitle: "نیاز به اطلاعات بیشتر",
  rejectedTitle: "درخواست رد شد",
  rejectedText: "می‌توانی اطلاعات را اصلاح کنی یا با پشتیبانی هماهنگ شوی.",
  lockedTitle: "دسترسی محدود است",
  lockedText: "این صفحه فقط برای حساب مربی فعال است.",
  statusReason: "دلیل بررسی",
  selectedDisciplines: "رشته‌های انتخاب‌شده",
  documents: "مدارک",
  submittedAt: "زمان ارسال",
  noItems: "هنوز موردی ثبت نشده است.",
  localDisciplineHint:
    "فعلاً شناسه رشته‌ها از API جداگانه دریافت نمی‌شود؛ شناسه واقعی رشته را وارد کن.",
  validationRequired: "فیلدهای ضروری را کامل کن.",
  validationDiscipline: "حداقل یک رشته با شناسه معتبر لازم است.",
  validationNationalId: "مدرک کارت ملی لازم است.",
  validationCredential: "مدرک مربیگری یا گواهی ورزشی لازم است.",
  supportHint: "برای پیگیری، پیام پشتیبانی را از مسیرهای رسمی QuestLine ارسال کن."
};

const steps: Array<{ id: StepId; label: string }> = [
  { id: "identity", label: "هویت" },
  { id: "address", label: "آدرس" },
  { id: "disciplines", label: "رشته" },
  { id: "documents", label: "مدارک" },
  { id: "bank", label: "بانک" },
  { id: "review", label: "بازبینی" }
];

// TODO(MVP): Replace these labels with an active SportDiscipline API.
const localDisciplineOptions: Array<Omit<DisciplineOption, "id">> = [
  { code: "SWIMMING", label: "شنا" },
  { code: "BODYBUILDING", label: "بدنسازی" },
  { code: "RUNNING", label: "دویدن" },
  { code: "FOOTBALL", label: "فوتبال" },
  { code: "FUTSAL", label: "فوتسال" },
  { code: "BASKETBALL", label: "بسکتبال" },
  { code: "VOLLEYBALL", label: "والیبال" },
  { code: "MARTIAL_ARTS", label: "رزمی" },
  { code: "TENNIS", label: "تنیس" },
  { code: "GENERAL_FITNESS", label: "آمادگی عمومی" },
  { code: "OTHER", label: "سایر" }
];

const documentTypeLabels: Record<CoachVerificationDocumentType, string> = {
  NATIONAL_ID: "کارت ملی",
  SPORT_CERTIFICATE: "گواهی ورزشی",
  CREDENTIAL: "مدرک مربیگری",
  BANK_INFO: "اطلاعات بانکی",
  OTHER: "سایر"
};

const statusLabels: Record<
  CoachVerificationStatusResponse["verification"]["status"],
  string
> = {
  DRAFT: "پیش‌نویس",
  PENDING_REVIEW: "در انتظار بررسی",
  NEEDS_MORE_INFO: "نیاز به اطلاعات بیشتر",
  APPROVED: "تایید شده",
  REJECTED: "رد شده",
  SUSPENDED: "تعلیق شده"
};

const statusTones: Record<
  CoachVerificationStatusResponse["verification"]["status"],
  "neutral" | "success" | "warning" | "danger"
> = {
  DRAFT: "neutral",
  PENDING_REVIEW: "warning",
  NEEDS_MORE_INFO: "warning",
  APPROVED: "success",
  REJECTED: "danger",
  SUSPENDED: "danger"
};

const initialDocuments: DocumentDraft[] = [
  {
    id: "national-id",
    type: "NATIONAL_ID",
    storageKey: "",
    fileName: "",
    mimeType: "",
    sportDisciplineCode: ""
  },
  {
    id: "sport-certificate",
    type: "SPORT_CERTIFICATE",
    storageKey: "",
    fileName: "",
    mimeType: "",
    sportDisciplineCode: ""
  }
];

export default function CoachVerificationPage() {
  return (
    <AuthShell className="max-w-[448px]">
      <RequireRole allowedRoles={["COACH"]}>
        {({ accessToken }) => (
          <CoachVerificationContent accessToken={accessToken} />
        )}
      </RequireRole>
    </AuthShell>
  );
}

function CoachVerificationContent({ accessToken }: { accessToken: string }) {
  const [status, setStatus] = useState<CoachVerificationStatusResponse | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadStatus() {
    setIsLoading(true);
    setError("");

    try {
      setStatus(await getCoachVerificationStatus(accessToken));
    } catch (statusError) {
      setError(
        statusError instanceof Error
          ? statusError.message
          : "وضعیت تایید دریافت نشد."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  return (
    <div className="flex flex-1 flex-col gap-section py-4" dir="rtl">
      <PageHeader
        description={copy.description}
        kicker={copy.kicker}
        title={copy.title}
      />

      {isLoading ? (
        <div className="grid gap-3">
          <LoadingSkeleton />
          <LoadingSkeleton className="h-40 w-full" />
        </div>
      ) : null}

      {!isLoading && error ? (
        <ErrorState
          action={<Button onClick={() => void loadStatus()}>{copy.retry}</Button>}
          description={error}
          title={copy.errorTitle}
        />
      ) : null}

      {!isLoading && status ? (
        <VerificationState
          accessToken={accessToken}
          status={status}
          onStatusChange={setStatus}
        />
      ) : null}
    </div>
  );
}

function VerificationState({
  accessToken,
  onStatusChange,
  status
}: {
  accessToken: string;
  onStatusChange: (status: CoachVerificationStatusResponse) => void;
  status: CoachVerificationStatusResponse;
}) {
  if (status.verification.status === "PENDING_REVIEW") {
    return (
      <ReadOnlyStatusCard
        description={copy.pendingText}
        status={status}
        title={copy.pendingTitle}
      />
    );
  }

  if (status.verification.status === "APPROVED") {
    return (
      <ReadOnlyStatusCard
        description={copy.approvedText}
        status={status}
        title={copy.approvedTitle}
      />
    );
  }

  return (
    <VerificationForm
      accessToken={accessToken}
      onStatusChange={onStatusChange}
      status={status}
    />
  );
}

function VerificationForm({
  accessToken,
  onStatusChange,
  status
}: {
  accessToken: string;
  onStatusChange: (status: CoachVerificationStatusResponse) => void;
  status: CoachVerificationStatusResponse;
}) {
  const [activeStep, setActiveStep] = useState<StepId>("identity");
  const [form, setForm] = useState<FormState>(() => ({
    legalFirstName: status.coachProfile.legalFirstName ?? "",
    legalLastName: status.coachProfile.legalLastName ?? "",
    nationalId: status.coachProfile.nationalId ?? "",
    phone: status.coachProfile.phone ?? "",
    address: status.coachProfile.address ?? "",
    shebaNumber: status.coachProfile.shebaNumber ?? ""
  }));
  const [disciplineIdsByCode, setDisciplineIdsByCode] = useState<
    Record<string, string>
  >(() => readDisciplineIds(status));
  const [selectedDisciplineCodes, setSelectedDisciplineCodes] = useState<
    string[]
  >(() => status.selectedDisciplines.map(({ sportDiscipline }) => sportDiscipline.code));
  const [documents, setDocuments] = useState<DocumentDraft[]>(() =>
    readDocumentDrafts(status)
  );
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const disciplineOptions = useMemo(
    () => buildDisciplineOptions(status, disciplineIdsByCode),
    [disciplineIdsByCode, status]
  );

  function updateForm(field: keyof FormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function updateDocument(
    id: string,
    field: keyof Omit<DocumentDraft, "id">,
    value: string
  ) {
    setDocuments((current) =>
      current.map((document) =>
        document.id === id ? { ...document, [field]: value } : document
      )
    );
  }

  function toggleDiscipline(code: string) {
    setSelectedDisciplineCodes((current) =>
      current.includes(code)
        ? current.filter((item) => item !== code)
        : [...current, code]
    );
  }

  function addDocument() {
    setDocuments((current) => [
      ...current,
      {
        id: `document-${Date.now()}`,
        type: "OTHER",
        storageKey: "",
        fileName: "",
        mimeType: "",
        sportDisciplineCode: ""
      }
    ]);
  }

  function removeDocument(id: string) {
    setDocuments((current) => current.filter((document) => document.id !== id));
  }

  async function handleSubmit() {
    const payload = buildPayload(
      form,
      documents,
      selectedDisciplineCodes,
      disciplineIdsByCode
    );
    const validationError = validatePayload(payload);

    if (validationError) {
      setFormError(validationError);
      return;
    }

    setFormError("");
    setIsSubmitting(true);

    try {
      onStatusChange(await submitCoachVerification(accessToken, payload));
    } catch (submitError) {
      setFormError(
        submitError instanceof Error
          ? submitError.message
          : "ارسال درخواست انجام نشد."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="grid gap-4">
      {status.verification.status === "NEEDS_MORE_INFO" ? (
        <ReviewReasonCard title={copy.needsInfoTitle} status={status} />
      ) : null}

      {status.verification.status === "REJECTED" ? (
        <ReviewReasonCard
          description={copy.rejectedText}
          title={copy.rejectedTitle}
          status={status}
        />
      ) : null}

      {formError ? (
        <Toast description={formError} title={copy.errorTitle} tone="danger" />
      ) : null}

      <StepTabs activeStep={activeStep} onStepChange={setActiveStep} />

      <Card>
        {activeStep === "identity" ? (
          <div className="grid gap-3">
            <Field label="نام قانونی">
              <Input
                value={form.legalFirstName}
                onChange={(event) =>
                  updateForm("legalFirstName", event.target.value)
                }
              />
            </Field>
            <Field label="نام خانوادگی قانونی">
              <Input
                value={form.legalLastName}
                onChange={(event) =>
                  updateForm("legalLastName", event.target.value)
                }
              />
            </Field>
            <Field label="کد ملی">
              <Input
                inputMode="numeric"
                value={form.nationalId}
                onChange={(event) => updateForm("nationalId", event.target.value)}
              />
            </Field>
            <Field label="شماره تماس">
              <Input
                inputMode="tel"
                value={form.phone}
                onChange={(event) => updateForm("phone", event.target.value)}
              />
            </Field>
          </div>
        ) : null}

        {activeStep === "address" ? (
          <Field label="آدرس">
            <Textarea
              value={form.address}
              onChange={(event) => updateForm("address", event.target.value)}
            />
          </Field>
        ) : null}

        {activeStep === "disciplines" ? (
          <div className="grid gap-3">
            <p className="text-ql-body text-secondary">
              {copy.localDisciplineHint}
            </p>
            {disciplineOptions.map((option) => {
              const isSelected = selectedDisciplineCodes.includes(option.code);

              return (
                <div
                  className="rounded-card border border-border bg-surface-soft p-3"
                  key={option.code}
                >
                  <label className="flex items-center gap-2 text-ql-body font-medium text-foreground">
                    <input
                      checked={isSelected}
                      onChange={() => toggleDiscipline(option.code)}
                      type="checkbox"
                    />
                    {option.label}
                  </label>
                  <Input
                    className="mt-3 text-left"
                    dir="ltr"
                    placeholder="UUID"
                    value={disciplineIdsByCode[option.code] ?? ""}
                    onChange={(event) =>
                      setDisciplineIdsByCode((current) => ({
                        ...current,
                        [option.code]: event.target.value
                      }))
                    }
                  />
                </div>
              );
            })}
          </div>
        ) : null}

        {activeStep === "documents" ? (
          <div className="grid gap-3">
            {documents.map((document) => (
              <DocumentEditor
                document={document}
                key={document.id}
                selectedOptions={disciplineOptions.filter((option) =>
                  selectedDisciplineCodes.includes(option.code)
                )}
                onRemove={() => removeDocument(document.id)}
                onUpdate={(field, value) =>
                  updateDocument(document.id, field, value)
                }
              />
            ))}
            <Button className="w-full" variant="secondary" onClick={addDocument}>
              افزودن مدرک
            </Button>
          </div>
        ) : null}

        {activeStep === "bank" ? (
          <Field label="شماره شبا">
            <Input
              className="text-left"
              dir="ltr"
              value={form.shebaNumber}
              onChange={(event) => updateForm("shebaNumber", event.target.value)}
            />
          </Field>
        ) : null}

        {activeStep === "review" ? (
          <ReviewStep
            documents={documents}
            form={form}
            selectedOptions={disciplineOptions.filter((option) =>
              selectedDisciplineCodes.includes(option.code)
            )}
          />
        ) : null}
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <Button
          disabled={steps.findIndex(({ id }) => id === activeStep) === 0}
          variant="secondary"
          onClick={() => setActiveStep(readPreviousStep(activeStep))}
        >
          قبلی
        </Button>
        {activeStep === "review" ? (
          <Button disabled={isSubmitting} onClick={() => void handleSubmit()}>
            {isSubmitting ? copy.submitting : copy.submit}
          </Button>
        ) : (
          <Button onClick={() => setActiveStep(readNextStep(activeStep))}>
            بعدی
          </Button>
        )}
      </div>
    </div>
  );
}

function Field({
  children,
  label
}: {
  children: React.ReactNode;
  label: string;
}) {
  return (
    <label className="grid gap-2">
      <span className="text-ql-body font-medium text-foreground">{label}</span>
      {children}
    </label>
  );
}

function StepTabs({
  activeStep,
  onStepChange
}: {
  activeStep: StepId;
  onStepChange: (step: StepId) => void;
}) {
  return (
    <div className="flex gap-2 overflow-x-auto rounded-control bg-surface-soft p-1">
      {steps.map((step) => (
        <button
          className={`min-h-10 shrink-0 rounded-control px-3 text-ql-meta font-semibold ${
            step.id === activeStep
              ? "bg-surface text-foreground shadow-surface"
              : "text-secondary"
          }`}
          key={step.id}
          onClick={() => onStepChange(step.id)}
          type="button"
        >
          {step.label}
        </button>
      ))}
    </div>
  );
}

function DocumentEditor({
  document,
  onRemove,
  onUpdate,
  selectedOptions
}: {
  document: DocumentDraft;
  onRemove: () => void;
  onUpdate: (field: keyof Omit<DocumentDraft, "id">, value: string) => void;
  selectedOptions: DisciplineOption[];
}) {
  return (
    <div className="grid gap-3 rounded-card border border-border bg-surface-soft p-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-ql-body font-medium text-foreground">مدرک</p>
        <Button size="sm" variant="ghost" onClick={onRemove}>
          حذف
        </Button>
      </div>
      <Field label="نوع مدرک">
        <select
          className="min-h-control w-full rounded-control border border-border bg-surface px-3 text-right text-ql-body text-foreground outline-none"
          value={document.type}
          onChange={(event) =>
            onUpdate(
              "type",
              event.target.value as CoachVerificationDocumentType
            )
          }
        >
          {Object.entries(documentTypeLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="کلید ذخیره‌سازی">
        <Input
          className="text-left"
          dir="ltr"
          value={document.storageKey}
          onChange={(event) => onUpdate("storageKey", event.target.value)}
        />
      </Field>
      <Field label="نام فایل اختیاری">
        <Input
          value={document.fileName}
          onChange={(event) => onUpdate("fileName", event.target.value)}
        />
      </Field>
      <Field label="نوع فایل اختیاری">
        <Input
          className="text-left"
          dir="ltr"
          placeholder="application/pdf"
          value={document.mimeType}
          onChange={(event) => onUpdate("mimeType", event.target.value)}
        />
      </Field>
      <Field label="رشته مرتبط اختیاری">
        <select
          className="min-h-control w-full rounded-control border border-border bg-surface px-3 text-right text-ql-body text-foreground outline-none"
          value={document.sportDisciplineCode}
          onChange={(event) =>
            onUpdate("sportDisciplineCode", event.target.value)
          }
        >
          <option value="">بدون رشته مشخص</option>
          {selectedOptions.map((option) => (
            <option key={option.code} value={option.code}>
              {option.label}
            </option>
          ))}
        </select>
      </Field>
    </div>
  );
}

function ReviewStep({
  documents,
  form,
  selectedOptions
}: {
  documents: DocumentDraft[];
  form: FormState;
  selectedOptions: DisciplineOption[];
}) {
  return (
    <div className="grid gap-4 text-ql-body text-secondary">
      <ReviewLine label="نام" value={`${form.legalFirstName} ${form.legalLastName}`} />
      <ReviewLine label="کد ملی" value={form.nationalId} />
      <ReviewLine label="شماره تماس" value={form.phone} />
      <ReviewLine label="آدرس" value={form.address} />
      <ReviewLine label="شبا" value={form.shebaNumber} />
      <div>
        <p className="font-medium text-foreground">{copy.selectedDisciplines}</p>
        <p className="mt-1">
          {selectedOptions.length
            ? selectedOptions.map(({ label }) => label).join("، ")
            : copy.noItems}
        </p>
      </div>
      <div>
        <p className="font-medium text-foreground">{copy.documents}</p>
        <p className="mt-1">
          {documents
            .filter(({ storageKey }) => storageKey.trim())
            .map(({ type }) => documentTypeLabels[type])
            .join("، ") || copy.noItems}
        </p>
      </div>
    </div>
  );
}

function ReviewLine({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="font-medium text-foreground">{label}</p>
      <p className="mt-1 break-words">{value || "ثبت نشده"}</p>
    </div>
  );
}

function ReadOnlyStatusCard({
  description,
  status,
  title
}: {
  description: string;
  status: CoachVerificationStatusResponse;
  title: string;
}) {
  return (
    <div className="grid gap-4">
      <Card>
        <Badge tone={statusTones[status.verification.status]}>
          {statusLabels[status.verification.status]}
        </Badge>
        <p className="mt-3 text-ql-card-title text-foreground">{title}</p>
        <p className="mt-2 text-ql-body text-secondary">{description}</p>
        {status.verification.submittedAt ? (
          <p className="mt-3 text-ql-meta text-muted">
            {copy.submittedAt}: {formatDate(status.verification.submittedAt)}
          </p>
        ) : null}
      </Card>
      <SummaryCard status={status} />
    </div>
  );
}

function ReviewReasonCard({
  description,
  status,
  title
}: {
  description?: string;
  status: CoachVerificationStatusResponse;
  title: string;
}) {
  return (
    <Card className="border-warning/30 bg-warning/10">
      <Badge tone="warning">{statusLabels[status.verification.status]}</Badge>
      <p className="mt-3 text-ql-card-title text-foreground">{title}</p>
      {description ? (
        <p className="mt-2 text-ql-body text-secondary">{description}</p>
      ) : null}
      <p className="mt-3 text-ql-body text-secondary">
        {copy.statusReason}: {status.verification.reviewReason ?? "ثبت نشده"}
      </p>
      {status.verification.status === "REJECTED" ? (
        <p className="mt-2 text-ql-body text-secondary">{copy.supportHint}</p>
      ) : null}
    </Card>
  );
}

function SummaryCard({ status }: { status: CoachVerificationStatusResponse }) {
  return (
    <Card>
      <p className="text-ql-card-title text-foreground">خلاصه پرونده</p>
      <div className="mt-4 grid gap-4 text-ql-body text-secondary">
        <div>
          <p className="font-medium text-foreground">{copy.selectedDisciplines}</p>
          <p className="mt-1">
            {status.selectedDisciplines.length
              ? status.selectedDisciplines
                  .map(({ sportDiscipline }) => sportDiscipline.nameFa)
                  .join("، ")
              : copy.noItems}
          </p>
        </div>
        <div>
          <p className="font-medium text-foreground">{copy.documents}</p>
          <p className="mt-1">
            {status.documents.length
              ? status.documents
                  .map(({ type }) => documentTypeLabels[type])
                  .join("، ")
              : copy.noItems}
          </p>
        </div>
      </div>
    </Card>
  );
}

function readDisciplineIds(
  status: CoachVerificationStatusResponse
): Record<string, string> {
  return Object.fromEntries(
    status.selectedDisciplines.map(({ sportDiscipline }) => [
      sportDiscipline.code,
      sportDiscipline.id
    ])
  );
}

function buildDisciplineOptions(
  status: CoachVerificationStatusResponse,
  disciplineIdsByCode: Record<string, string>
): DisciplineOption[] {
  const statusOptions = status.selectedDisciplines.map(({ sportDiscipline }) => ({
    code: sportDiscipline.code,
    label: sportDiscipline.nameFa,
    id: sportDiscipline.id
  }));
  const optionMap = new Map<string, DisciplineOption>();

  localDisciplineOptions.forEach((option) => {
    optionMap.set(option.code, {
      ...option,
      id: disciplineIdsByCode[option.code] ?? ""
    });
  });
  statusOptions.forEach((option) => optionMap.set(option.code, option));

  return Array.from(optionMap.values());
}

function readDocumentDrafts(
  status: CoachVerificationStatusResponse
): DocumentDraft[] {
  if (!status.documents.length) {
    return initialDocuments;
  }

  return status.documents.map((document) => {
    const linkedDiscipline = status.selectedDisciplines.find(
      ({ sportDisciplineId }) => sportDisciplineId === document.sportDisciplineId
    );

    return {
      id: document.id,
      type: document.type,
      storageKey: document.storageKey,
      fileName: document.fileName ?? "",
      mimeType: document.mimeType ?? "",
      sportDisciplineCode: linkedDiscipline?.sportDiscipline.code ?? ""
    };
  });
}

function buildPayload(
  form: FormState,
  documents: DocumentDraft[],
  selectedDisciplineCodes: string[],
  disciplineIdsByCode: Record<string, string>
): SubmitCoachVerificationPayload {
  return {
    legalFirstName: form.legalFirstName.trim(),
    legalLastName: form.legalLastName.trim(),
    nationalId: form.nationalId.trim(),
    address: form.address.trim(),
    phone: form.phone.trim(),
    shebaNumber: form.shebaNumber.trim(),
    sportDisciplineIds: selectedDisciplineCodes
      .map((code) => disciplineIdsByCode[code]?.trim())
      .filter((id): id is string => Boolean(id)),
    documents: documents
      .filter((document) => document.storageKey.trim())
      .map((document) => ({
        type: document.type,
        storageKey: document.storageKey.trim(),
        fileName: document.fileName.trim() || undefined,
        mimeType: document.mimeType.trim() || undefined,
        sportDisciplineId: document.sportDisciplineCode
          ? disciplineIdsByCode[document.sportDisciplineCode]?.trim()
          : undefined
      }))
  };
}

function validatePayload(payload: SubmitCoachVerificationPayload): string {
  const hasRequiredProfile =
    payload.legalFirstName &&
    payload.legalLastName &&
    payload.nationalId &&
    payload.address &&
    payload.phone &&
    payload.shebaNumber;
  const hasValidDisciplines =
    payload.sportDisciplineIds.length > 0 &&
    payload.sportDisciplineIds.every(isUuid);
  const hasNationalId = payload.documents.some(
    ({ type }) => type === "NATIONAL_ID"
  );
  const hasCredential = payload.documents.some(
    ({ type }) => type === "SPORT_CERTIFICATE" || type === "CREDENTIAL"
  );

  if (!hasRequiredProfile) {
    return copy.validationRequired;
  }

  if (!hasValidDisciplines) {
    return copy.validationDiscipline;
  }

  if (!hasNationalId) {
    return copy.validationNationalId;
  }

  if (!hasCredential) {
    return copy.validationCredential;
  }

  return "";
}

function readPreviousStep(activeStep: StepId): StepId {
  const index = steps.findIndex(({ id }) => id === activeStep);

  return steps[Math.max(0, index - 1)].id;
}

function readNextStep(activeStep: StepId): StepId {
  const index = steps.findIndex(({ id }) => id === activeStep);

  return steps[Math.min(steps.length - 1, index + 1)].id;
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
}
