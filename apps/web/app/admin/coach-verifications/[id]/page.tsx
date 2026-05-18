"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { RequireRole } from "../../../../components/auth";
import { AuthShell } from "../../../../components/shells";
import {
  Badge,
  Button,
  Card,
  ErrorState,
  LoadingSkeleton,
  PageHeader,
  Textarea,
  Toast
} from "../../../../components/ui";
import {
  getAdminCoachVerification,
  reviewAdminCoachVerification,
  type AdminCoachVerification,
  type CoachSportDisciplineApprovalStatus,
  type CoachVerificationDocumentType,
  type CoachVerificationStatus,
  type ReviewAdminCoachVerificationPayload
} from "../../../../lib/auth-client";

type ReviewStatus = Extract<
  CoachVerificationStatus,
  "APPROVED" | "REJECTED" | "NEEDS_MORE_INFO" | "SUSPENDED"
>;

type DisciplineReviewStatus = Extract<
  CoachSportDisciplineApprovalStatus,
  "APPROVED" | "REJECTED" | "NEEDS_MORE_INFO" | "SUSPENDED"
>;

type DisciplineDecisionState = {
  enabled: boolean;
  status: DisciplineReviewStatus;
  reviewReason: string;
};

const reviewStatuses: Array<{ value: ReviewStatus; label: string }> = [
  { value: "APPROVED", label: "تایید شده" },
  { value: "REJECTED", label: "رد شده" },
  { value: "NEEDS_MORE_INFO", label: "نیاز به اطلاعات بیشتر" },
  { value: "SUSPENDED", label: "تعلیق شده" }
];

const disciplineStatuses: Array<{
  value: DisciplineReviewStatus;
  label: string;
}> = reviewStatuses;

const statusLabels: Record<CoachVerificationStatus, string> = {
  DRAFT: "پیش‌نویس",
  PENDING_REVIEW: "در انتظار بررسی",
  NEEDS_MORE_INFO: "نیاز به اطلاعات بیشتر",
  APPROVED: "تایید شده",
  REJECTED: "رد شده",
  SUSPENDED: "تعلیق شده"
};

const statusTones: Record<
  CoachVerificationStatus | CoachSportDisciplineApprovalStatus,
  "neutral" | "success" | "warning" | "danger"
> = {
  DRAFT: "neutral",
  PENDING_REVIEW: "warning",
  NEEDS_MORE_INFO: "warning",
  APPROVED: "success",
  REJECTED: "danger",
  SUSPENDED: "danger"
};

const documentTypeLabels: Record<CoachVerificationDocumentType, string> = {
  NATIONAL_ID: "کارت ملی",
  SPORT_CERTIFICATE: "گواهی ورزشی",
  CREDENTIAL: "مدرک مربیگری",
  BANK_INFO: "اطلاعات بانکی",
  OTHER: "سایر"
};

export default function AdminCoachVerificationDetailPage() {
  return (
    <AuthShell className="max-w-3xl">
      <RequireRole allowedRoles={["SUPER_ADMIN", "MODERATOR"]}>
        {({ accessToken }) => (
          <AdminCoachVerificationDetailContent accessToken={accessToken} />
        )}
      </RequireRole>
    </AuthShell>
  );
}

function AdminCoachVerificationDetailContent({
  accessToken
}: {
  accessToken: string;
}) {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [verification, setVerification] =
    useState<AdminCoachVerification | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<ReviewStatus>("APPROVED");
  const [reviewReason, setReviewReason] = useState("");
  const [disciplineDecisions, setDisciplineDecisions] = useState<
    Record<string, DisciplineDecisionState>
  >({});

  async function loadDetail() {
    setIsLoading(true);
    setError("");
    setSuccess("");

    try {
      const result = await getAdminCoachVerification(accessToken, id);
      setVerification(result);
      setStatus(readDefaultReviewStatus(result.status));
      setReviewReason(result.reviewReason ?? "");
      setDisciplineDecisions(readInitialDisciplineDecisions(result));
    } catch (detailError) {
      setError(
        detailError instanceof Error
          ? detailError.message
          : "جزئیات درخواست دریافت نشد."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadDetail();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, id]);

  const coachName = useMemo(() => {
    if (!verification) {
      return "";
    }

    return (
      [
        verification.coachProfile.legalFirstName,
        verification.coachProfile.legalLastName
      ]
        .filter(Boolean)
        .join(" ") ||
      verification.coachProfile.publicName ||
      verification.user.displayName ||
      "مربی بدون نام"
    );
  }, [verification]);

  function updateDecision(
    sportDisciplineId: string,
    patch: Partial<DisciplineDecisionState>
  ) {
    setDisciplineDecisions((current) => ({
      ...current,
      [sportDisciplineId]: {
        ...current[sportDisciplineId],
        ...patch
      }
    }));
  }

  async function handleSubmit() {
    if (requiresReason(status) && !reviewReason.trim()) {
      setError("برای این وضعیت، دلیل بررسی لازم است.");
      return;
    }

    const decisions = Object.entries(disciplineDecisions)
      .filter(([, decision]) => decision.enabled)
      .map(([sportDisciplineId, decision]) => ({
        sportDisciplineId,
        status: decision.status,
        reviewReason: decision.reviewReason.trim() || undefined
      }));
    const missingDisciplineReason = decisions.some(
      (decision) => requiresReason(decision.status) && !decision.reviewReason
    );

    if (missingDisciplineReason) {
      setError("برای تصمیم‌های منفی رشته، دلیل لازم است.");
      return;
    }

    const payload: ReviewAdminCoachVerificationPayload = {
      status,
      reviewReason: reviewReason.trim() || undefined,
      disciplineDecisions: decisions.length ? decisions : undefined
    };

    setIsSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const result = await reviewAdminCoachVerification(accessToken, id, payload);
      setVerification(result);
      setStatus(readDefaultReviewStatus(result.status));
      setReviewReason(result.reviewReason ?? "");
      setDisciplineDecisions(readInitialDisciplineDecisions(result));
      setSuccess(`نتیجه بررسی ثبت شد. وضعیت فعلی: ${statusLabels[result.status]}`);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "ثبت نتیجه بررسی انجام نشد."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="flex flex-1 flex-col gap-section py-4" dir="rtl">
      <PageHeader
        kicker="بررسی مربی"
        title={coachName || "جزئیات درخواست"}
        description="اطلاعات پرونده را بررسی و نتیجه را ثبت کن."
        action={
          <Link
            className="inline-flex min-h-control items-center justify-center rounded-control border border-border bg-surface px-card text-ql-body font-semibold text-foreground shadow-surface"
            href="/admin/coach-verifications"
          >
            بازگشت به فهرست
          </Link>
        }
      />

      {isLoading ? (
        <div className="grid gap-3">
          <LoadingSkeleton />
          <LoadingSkeleton className="h-40 w-full" />
        </div>
      ) : null}

      {!isLoading && error && !verification ? (
        <ErrorState
          action={<Button onClick={() => void loadDetail()}>تلاش دوباره</Button>}
          description={error}
          title="خطا"
        />
      ) : null}

      {verification ? (
        <div className="grid gap-4">
          {error ? (
            <Toast description={error} title="خطا" tone="danger" />
          ) : null}
          {success ? (
            <Toast description={success} title="ثبت شد" tone="success" />
          ) : null}

          <OverviewCard verification={verification} />
          <DisciplinesCard verification={verification} />
          <DocumentsCard verification={verification} />

          <Card>
            <p className="text-ql-card-title text-foreground">ثبت نتیجه بررسی</p>
            <div className="mt-4 grid gap-3">
              <label className="grid gap-2">
                <span className="text-ql-body font-medium text-foreground">
                  وضعیت نهایی
                </span>
                <select
                  className="min-h-control w-full rounded-control border border-border bg-surface-soft px-3 text-right text-ql-body text-foreground outline-none"
                  value={status}
                  onChange={(event) => setStatus(event.target.value as ReviewStatus)}
                >
                  {reviewStatuses.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-2">
                <span className="text-ql-body font-medium text-foreground">
                  دلیل بررسی
                </span>
                <Textarea
                  value={reviewReason}
                  onChange={(event) => setReviewReason(event.target.value)}
                />
              </label>
            </div>
          </Card>

          <Card>
            <p className="text-ql-card-title text-foreground">تصمیم رشته‌ها</p>
            <div className="mt-4 grid gap-3">
              {verification.selectedDisciplines.map((approval) => {
                const decision =
                  disciplineDecisions[approval.sportDisciplineId] ??
                  readDefaultDecision(approval.status);

                return (
                  <div
                    className="grid gap-3 rounded-card border border-border bg-surface-soft p-3"
                    key={approval.id}
                  >
                    <label className="flex items-center gap-2 text-ql-body font-medium text-foreground">
                      <input
                        checked={decision.enabled}
                        type="checkbox"
                        onChange={(event) =>
                          updateDecision(approval.sportDisciplineId, {
                            enabled: event.target.checked
                          })
                        }
                      />
                      {approval.sportDiscipline.nameFa}
                    </label>
                    <select
                      className="min-h-control w-full rounded-control border border-border bg-surface px-3 text-right text-ql-body text-foreground outline-none"
                      disabled={!decision.enabled}
                      value={decision.status}
                      onChange={(event) =>
                        updateDecision(approval.sportDisciplineId, {
                          status: event.target.value as DisciplineReviewStatus
                        })
                      }
                    >
                      {disciplineStatuses.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    <Textarea
                      disabled={!decision.enabled}
                      placeholder="دلیل اختیاری یا ضروری برای تصمیم منفی"
                      value={decision.reviewReason}
                      onChange={(event) =>
                        updateDecision(approval.sportDisciplineId, {
                          reviewReason: event.target.value
                        })
                      }
                    />
                  </div>
                );
              })}
            </div>
          </Card>

          <Button disabled={isSubmitting} onClick={() => void handleSubmit()}>
            {isSubmitting ? "در حال ثبت..." : "ثبت نتیجه بررسی"}
          </Button>
        </div>
      ) : null}
    </main>
  );
}

function OverviewCard({
  verification
}: {
  verification: AdminCoachVerification;
}) {
  const profile = verification.coachProfile;

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-ql-card-title text-foreground">اطلاعات پرونده</p>
          <p className="mt-1 text-ql-body text-secondary">{verification.user.mobile}</p>
        </div>
        <Badge tone={statusTones[verification.status]}>
          {statusLabels[verification.status]}
        </Badge>
      </div>
      <div className="mt-4 grid gap-3 text-ql-body text-secondary">
        <InfoLine label="نام" value={`${profile.legalFirstName ?? ""} ${profile.legalLastName ?? ""}`.trim()} />
        <InfoLine label="کد ملی" value={profile.nationalId} />
        <InfoLine label="تلفن" value={profile.phone} />
        <InfoLine label="شهر" value={profile.city} />
        <InfoLine label="آدرس" value={profile.address} />
        <InfoLine label="شبا" value={profile.shebaNumber} />
        <InfoLine
          label="ارسال"
          value={verification.submittedAt ? formatDate(verification.submittedAt) : null}
        />
        <InfoLine
          label="بررسی"
          value={verification.reviewedAt ? formatDate(verification.reviewedAt) : null}
        />
        <InfoLine label="دلیل" value={verification.reviewReason} />
      </div>
    </Card>
  );
}

function DisciplinesCard({
  verification
}: {
  verification: AdminCoachVerification;
}) {
  return (
    <Card>
      <p className="text-ql-card-title text-foreground">رشته‌ها</p>
      <div className="mt-4 grid gap-3">
        {verification.selectedDisciplines.map((approval) => (
          <div
            className="rounded-card border border-border bg-surface-soft p-3"
            key={approval.id}
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-ql-body font-medium text-foreground">
                {approval.sportDiscipline.nameFa}
              </p>
              <Badge tone={statusTones[approval.status]}>
                {statusLabels[approval.status]}
              </Badge>
            </div>
            {approval.reviewReason ? (
              <p className="mt-2 text-ql-body text-secondary">
                {approval.reviewReason}
              </p>
            ) : null}
          </div>
        ))}
      </div>
    </Card>
  );
}

function DocumentsCard({
  verification
}: {
  verification: AdminCoachVerification;
}) {
  return (
    <Card>
      <p className="text-ql-card-title text-foreground">مدارک</p>
      <div className="mt-4 grid gap-3">
        {verification.documents.map((document) => (
          <div
            className="rounded-card border border-border bg-surface-soft p-3"
            key={document.id}
          >
            <p className="text-ql-body font-medium text-foreground">
              {documentTypeLabels[document.type]}
            </p>
            <InfoLine label="نام فایل" value={document.fileName} />
            <InfoLine label="نوع فایل" value={document.mimeType} />
            <InfoLine label="رشته مرتبط" value={document.sportDisciplineId} />
            <p className="mt-2 break-all text-left text-ql-meta text-muted" dir="ltr">
              {document.storageKey}
            </p>
          </div>
        ))}
      </div>
    </Card>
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
      <p className="mt-1 break-words text-ql-body text-secondary">
        {value || "ثبت نشده"}
      </p>
    </div>
  );
}

function readInitialDisciplineDecisions(
  verification: AdminCoachVerification
): Record<string, DisciplineDecisionState> {
  return Object.fromEntries(
    verification.selectedDisciplines.map((approval) => [
      approval.sportDisciplineId,
      readDefaultDecision(approval.status)
    ])
  );
}

function readDefaultDecision(
  status: CoachSportDisciplineApprovalStatus
): DisciplineDecisionState {
  const reviewStatus: DisciplineReviewStatus =
    status === "REJECTED" ||
    status === "NEEDS_MORE_INFO" ||
    status === "SUSPENDED"
      ? status
      : "APPROVED";

  return {
    enabled: false,
    status: reviewStatus,
    reviewReason: ""
  };
}

function readDefaultReviewStatus(status: CoachVerificationStatus): ReviewStatus {
  return status === "APPROVED" ? "SUSPENDED" : "APPROVED";
}

function requiresReason(status: ReviewStatus | DisciplineReviewStatus): boolean {
  return (
    status === "REJECTED" ||
    status === "NEEDS_MORE_INFO" ||
    status === "SUSPENDED"
  );
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}
