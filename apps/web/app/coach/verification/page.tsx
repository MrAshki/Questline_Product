"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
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
  getSportDisciplines,
  submitCoachVerification,
  type CoachVerificationDocumentType,
  type CoachVerificationStatusResponse,
  type SportDisciplineOption,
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
  sportDisciplineId: string;
};

const copy = {
  kicker: "تایید مربی",
  title: "تکمیل اطلاعات مربی",
  description: "اطلاعات لازم برای بررسی حساب مربی را وارد کن.",
  errorTitle: "خطا",
  retry: "تلاش دوباره",
  submit: "ارسال برای بررسی",
  resubmit: "ارسال دوباره برای بررسی",
  submitting: "در حال ارسال...",
  pendingTitle: "در انتظار بررسی",
  pendingText: "درخواست تو ثبت شده و در حال بررسی ادمین است. تا پایان بررسی امکان ویرایش ندارد.",
  approvedTitle: "تایید شده",
  approvedText: "حساب مربی تایید شده است. در این وضعیت فرم ارسال دوباره نمایش داده نمی‌شود.",
  suspendedTitle: "حساب مربی مسدود است",
  suspendedText: "دسترسی مربی فعلا تعلیق شده است. برای پیگیری از مسیرهای رسمی QuestLine با پشتیبانی هماهنگ شو.",
  needsInfoTitle: "نیاز به اطلاعات بیشتر",
  needsInfoText: "دلیل بررسی را بخوان، اطلاعات را اصلاح کن و دوباره برای بررسی بفرست.",
  rejectedTitle: "درخواست رد شده",
  rejectedText: "می‌توانی اطلاعات را اصلاح کنی و دوباره برای بررسی بفرستی، یا با پشتیبانی هماهنگ شوی.",
  statusReason: "دلیل بررسی",
  selectedDisciplines: "رشته‌های انتخاب‌شده",
  documents: "مدارک",
  submittedAt: "زمان ارسال",
  reviewedAt: "زمان بررسی",
  noItems: "هنوز موردی ثبت نشده است.",
  noDisciplines: "رشته فعالی برای انتخاب دریافت نشد.",
  validationRequired: "فیلدهای ضروری را کامل کن.",
  validationDiscipline: "حداقل یک رشته ورزشی لازم است.",
  validationNationalId: "مدرک کارت ملی لازم است.",
  validationCredential: "مدرک مربیگری یا گواهی ورزشی لازم است.",
  supportHint: "برای پیگیری، پیام پشتیبانی را از مسیرهای رسمی QuestLine ارسال کن.",
  summaryTitle: "خلاصه پرونده",
  noFile: "فایلی انتخاب نشده است.",
  notSet: "ثبت نشده"
};

const steps: Array<{ id: StepId; label: string }> = [
  { id: "identity", label: "هویت" },
  { id: "address", label: "آدرس" },
  { id: "disciplines", label: "رشته" },
  { id: "documents", label: "مدارک" },
  { id: "bank", label: "بانک" },
  { id: "review", label: "بازبینی" }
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
    sportDisciplineId: ""
  },
  {
    id: "sport-certificate",
    type: "SPORT_CERTIFICATE",
    storageKey: "",
    fileName: "",
    mimeType: "",
    sportDisciplineId: ""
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
  const [disciplines, setDisciplines] = useState<SportDisciplineOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadPageData() {
    setIsLoading(true);
    setError("");

    try {
      const [statusResult, disciplinesResult] = await Promise.all([
        getCoachVerificationStatus(accessToken),
        getSportDisciplines()
      ]);

      setStatus(statusResult);
      setDisciplines(disciplinesResult.sportDisciplines);
    } catch (pageError) {
      setError(
        pageError instanceof Error
          ? pageError.message
          : "اطلاعات صفحه دریافت نشد."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadPageData();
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
          action={
            <Button onClick={() => void loadPageData()}>{copy.retry}</Button>
          }
          description={error}
          title={copy.errorTitle}
        />
      ) : null}

      {!isLoading && status ? (
        <VerificationState
          accessToken={accessToken}
          disciplines={disciplines}
          status={status}
          onStatusChange={setStatus}
        />
      ) : null}
    </div>
  );
}

function VerificationState({
  accessToken,
  disciplines,
  onStatusChange,
  status
}: {
  accessToken: string;
  disciplines: SportDisciplineOption[];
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

  if (status.verification.status === "SUSPENDED") {
    return (
      <ReadOnlyStatusCard
        description={copy.suspendedText}
        status={status}
        title={copy.suspendedTitle}
      />
    );
  }

  return (
    <VerificationForm
      accessToken={accessToken}
      disciplines={disciplines}
      onStatusChange={onStatusChange}
      status={status}
    />
  );
}

function VerificationForm({
  accessToken,
  disciplines,
  onStatusChange,
  status
}: {
  accessToken: string;
  disciplines: SportDisciplineOption[];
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
  const [selectedDisciplineIds, setSelectedDisciplineIds] = useState<string[]>(
    () => status.selectedDisciplines.map(({ sportDisciplineId }) => sportDisciplineId)
  );
  const [documents, setDocuments] = useState<DocumentDraft[]>(() =>
    readDocumentDrafts(status)
  );
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isResubmission =
    status.verification.status === "NEEDS_MORE_INFO" ||
    status.verification.status === "REJECTED";

  const selectedDisciplineOptions = useMemo(
    () =>
      disciplines.filter((discipline) =>
        selectedDisciplineIds.includes(discipline.id)
      ),
    [disciplines, selectedDisciplineIds]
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

  function toggleDiscipline(id: string) {
    setSelectedDisciplineIds((current) => {
      const next = current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id];

      setDocuments((currentDocuments) =>
        currentDocuments.map((document) =>
          document.sportDisciplineId && !next.includes(document.sportDisciplineId)
            ? { ...document, sportDisciplineId: "" }
            : document
        )
      );

      return next;
    });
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
        sportDisciplineId: ""
      }
    ]);
  }

  function removeDocument(id: string) {
    setDocuments((current) => current.filter((document) => document.id !== id));
  }

  async function handleSubmit() {
    const payload = buildPayload(form, documents, selectedDisciplineIds);
    const validationError = validatePayload(payload);

    if (validationError) {
      setFormError(validationError);
      return;
    }

    setFormError("");
    setIsSubmitting(true);

    try {
      const nextStatus = await submitCoachVerification(accessToken, payload);
      onStatusChange(nextStatus);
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
        <ReviewReasonCard
          description={copy.needsInfoText}
          title={copy.needsInfoTitle}
          status={status}
        />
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
          <DisciplineSelector
            disciplines={disciplines}
            selectedDisciplineIds={selectedDisciplineIds}
            onToggle={toggleDiscipline}
          />
        ) : null}

        {activeStep === "documents" ? (
          <div className="grid gap-3">
            {documents.map((document) => (
              <DocumentEditor
                document={document}
                key={document.id}
                selectedOptions={selectedDisciplineOptions}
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
            selectedOptions={selectedDisciplineOptions}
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
            {isSubmitting
              ? copy.submitting
              : isResubmission
                ? copy.resubmit
                : copy.submit}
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

function Field({ children, label }: { children: ReactNode; label: string }) {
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

function DisciplineSelector({
  disciplines,
  onToggle,
  selectedDisciplineIds
}: {
  disciplines: SportDisciplineOption[];
  onToggle: (id: string) => void;
  selectedDisciplineIds: string[];
}) {
  if (!disciplines.length) {
    return (
      <Toast
        description="بعد از اضافه شدن داده‌های پایه، این بخش قابل انتخاب می‌شود."
        title={copy.noDisciplines}
        tone="warning"
      />
    );
  }

  return (
    <div className="grid gap-3">
      {disciplines.map((discipline) => {
        const isSelected = selectedDisciplineIds.includes(discipline.id);

        return (
          <button
            className="rounded-card border border-border bg-surface-soft p-3 text-right transition-colors data-[selected=true]:border-action data-[selected=true]:bg-surface"
            data-selected={isSelected}
            key={discipline.id}
            onClick={() => onToggle(discipline.id)}
            type="button"
          >
            <span className="block text-ql-card-title text-foreground">
              {discipline.nameFa}
            </span>
            <span className="mt-1 block text-ql-meta text-secondary" dir="ltr">
              {discipline.code}
            </span>
          </button>
        );
      })}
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
  selectedOptions: SportDisciplineOption[];
}) {
  function handleFileSelected(file: File | null) {
    if (!file) {
      return;
    }

    const storageKey = `dev/coach-verification/${Date.now()}-${file.name}`;

    onUpdate("fileName", file.name);
    onUpdate("mimeType", file.type || "application/octet-stream");
    onUpdate("storageKey", storageKey);
  }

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
      <div className="grid gap-2">
        <span className="text-ql-body font-medium text-foreground">
          انتخاب فایل
        </span>
        {/* TODO(MVP): Replace generated dev storageKey with real upload API/S3 key. */}
        <label
          className="inline-flex min-h-control cursor-pointer items-center justify-center rounded-control border border-border bg-surface px-card text-ql-body font-semibold text-foreground shadow-surface"
          htmlFor={`document-file-${document.id}`}
        >
          انتخاب فایل
        </label>
        <input
          className="sr-only"
          id={`document-file-${document.id}`}
          onChange={(event) =>
            handleFileSelected(event.target.files?.item(0) ?? null)
          }
          type="file"
        />
        <p className="text-ql-body text-secondary">
          {document.fileName || copy.noFile}
        </p>
      </div>
      <Field label="رشته مرتبط اختیاری">
        <select
          className="min-h-control w-full rounded-control border border-border bg-surface px-3 text-right text-ql-body text-foreground outline-none"
          value={document.sportDisciplineId}
          onChange={(event) => onUpdate("sportDisciplineId", event.target.value)}
        >
          <option value="">بدون رشته مشخص</option>
          {selectedOptions.map((option) => (
            <option key={option.id} value={option.id}>
              {option.nameFa}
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
  selectedOptions: SportDisciplineOption[];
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
            ? selectedOptions.map(({ nameFa }) => nameFa).join("، ")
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
      <p className="mt-1 break-words">{value || copy.notSet}</p>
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
        <StatusDates status={status} />
        {status.verification.reviewReason ? (
          <p className="mt-3 text-ql-body text-secondary">
            {copy.statusReason}: {status.verification.reviewReason}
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
  description: string;
  status: CoachVerificationStatusResponse;
  title: string;
}) {
  const tone = status.verification.status === "REJECTED" ? "danger" : "warning";

  return (
    <Card className={tone === "danger" ? "border-danger/30 bg-danger/10" : "border-warning/30 bg-warning/10"}>
      <Badge tone={tone}>{statusLabels[status.verification.status]}</Badge>
      <p className="mt-3 text-ql-card-title text-foreground">{title}</p>
      <p className="mt-2 text-ql-body text-secondary">{description}</p>
      <p className="mt-3 text-ql-body text-secondary">
        {copy.statusReason}: {status.verification.reviewReason ?? copy.notSet}
      </p>
      {status.verification.status === "REJECTED" ? (
        <p className="mt-2 text-ql-body text-secondary">{copy.supportHint}</p>
      ) : null}
    </Card>
  );
}

function StatusDates({ status }: { status: CoachVerificationStatusResponse }) {
  return (
    <div className="mt-3 grid gap-1 text-ql-meta text-muted">
      {status.verification.submittedAt ? (
        <p>
          {copy.submittedAt}: {formatDate(status.verification.submittedAt)}
        </p>
      ) : null}
      {status.verification.reviewedAt ? (
        <p>
          {copy.reviewedAt}: {formatDate(status.verification.reviewedAt)}
        </p>
      ) : null}
    </div>
  );
}

function SummaryCard({ status }: { status: CoachVerificationStatusResponse }) {
  return (
    <Card>
      <p className="text-ql-card-title text-foreground">{copy.summaryTitle}</p>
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

function readDocumentDrafts(
  status: CoachVerificationStatusResponse
): DocumentDraft[] {
  if (!status.documents.length) {
    return initialDocuments;
  }

  return status.documents.map((document) => ({
    id: document.id,
    type: document.type,
    storageKey: document.storageKey,
    fileName: document.fileName ?? "",
    mimeType: document.mimeType ?? "",
    sportDisciplineId: document.sportDisciplineId ?? ""
  }));
}

function buildPayload(
  form: FormState,
  documents: DocumentDraft[],
  selectedDisciplineIds: string[]
): SubmitCoachVerificationPayload {
  return {
    legalFirstName: form.legalFirstName.trim(),
    legalLastName: form.legalLastName.trim(),
    nationalId: form.nationalId.trim(),
    address: form.address.trim(),
    phone: form.phone.trim(),
    shebaNumber: form.shebaNumber.trim(),
    sportDisciplineIds: selectedDisciplineIds,
    documents: documents
      .filter((document) => document.storageKey.trim())
      .map((document) => ({
        type: document.type,
        storageKey: document.storageKey.trim(),
        fileName: document.fileName.trim() || undefined,
        mimeType: document.mimeType.trim() || undefined,
        sportDisciplineId: document.sportDisciplineId || undefined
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
  const hasNationalId = payload.documents.some(
    ({ type }) => type === "NATIONAL_ID"
  );
  const hasCredential = payload.documents.some(
    ({ type }) => type === "SPORT_CERTIFICATE" || type === "CREDENTIAL"
  );

  if (!hasRequiredProfile) {
    return copy.validationRequired;
  }

  if (!payload.sportDisciplineIds.length) {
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
