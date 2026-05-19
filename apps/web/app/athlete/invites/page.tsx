"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RequireRole } from "../../../components/auth";
import { AuthShell } from "../../../components/shells";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  Modal,
  PageHeader,
  Toast
} from "../../../components/ui";
import {
  listAthleteInvites,
  respondAthleteInvite,
  type AthleteInvite,
  type CoachAthleteConnectionStatus,
  type RespondAthleteInvitePayload
} from "../../../lib/auth-client";

type PendingDecision = {
  invite: AthleteInvite;
  decision: RespondAthleteInvitePayload["decision"];
} | null;

const statusLabels: Record<CoachAthleteConnectionStatus, string> = {
  DRAFT: "پیش‌نویس",
  INVITED: "دعوت شده",
  PENDING_ACCEPTANCE: "در انتظار پاسخ",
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

export default function AthleteInvitesPage() {
  return (
    <AuthShell className="max-w-3xl">
      <RequireRole allowedRoles={["ATHLETE"]}>
        {({ accessToken }) => (
          <AthleteInvitesContent accessToken={accessToken} />
        )}
      </RequireRole>
    </AuthShell>
  );
}

function AthleteInvitesContent({ accessToken }: { accessToken: string }) {
  const [invites, setInvites] = useState<AthleteInvite[]>([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingDecision, setPendingDecision] = useState<PendingDecision>(null);

  async function loadInvites() {
    setIsLoading(true);
    setError("");

    try {
      const result = await listAthleteInvites(accessToken);
      setInvites(result.items);
    } catch (inviteError) {
      setError(
        inviteError instanceof Error
          ? inviteError.message
          : "دعوت‌ها دریافت نشد."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadInvites();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  async function handleRespond() {
    if (!pendingDecision) {
      return;
    }

    setIsSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const updatedInvite = await respondAthleteInvite(
        accessToken,
        pendingDecision.invite.id,
        {
          decision: pendingDecision.decision
        }
      );
      setInvites((current) =>
        current.map((invite) =>
          invite.id === updatedInvite.id ? updatedInvite : invite
        )
      );
      setSuccess(
        pendingDecision.decision === "ACCEPTED"
          ? "دعوت قبول شد. مرحله تکمیل اطلاعات بعداً فعال می‌شود."
          : "دعوت رد شد."
      );
      setPendingDecision(null);
    } catch (respondError) {
      setError(
        respondError instanceof Error
          ? respondError.message
          : "ثبت پاسخ انجام نشد."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-section py-4" dir="rtl">
      <PageHeader
        kicker="خانه ورزشکار"
        title="دعوت‌ها"
        description="دعوت مربی را بررسی کن. قبول دعوت فقط رابطه را وارد مرحله تکمیل اطلاعات می‌کند."
        action={
          <Link className="text-ql-body font-medium text-secondary" href="/athlete/dashboard">
            خانه ورزشکار
          </Link>
        }
      />

      {success ? (
        <Toast description={success} title="ثبت شد" tone="success" />
      ) : null}

      {isLoading ? (
        <div className="grid gap-3">
          <LoadingSkeleton />
          <LoadingSkeleton className="h-40 w-full" />
        </div>
      ) : null}

      {!isLoading && error ? (
        <ErrorState
          action={<Button onClick={() => void loadInvites()}>تلاش دوباره</Button>}
          description={error}
          title="خطا"
        />
      ) : null}

      {!isLoading && !error && invites.length === 0 ? (
        <EmptyState title="دعوت فعالی نداری" />
      ) : null}

      {!isLoading && !error && invites.length > 0 ? (
        <div className="grid gap-3">
          {invites.map((invite) => (
            <InviteCard
              invite={invite}
              key={invite.id}
              onAccept={() =>
                setPendingDecision({ invite, decision: "ACCEPTED" })
              }
              onReject={() =>
                setPendingDecision({ invite, decision: "REJECTED" })
              }
            />
          ))}
        </div>
      ) : null}

      <ResponseModal
        isSubmitting={isSubmitting}
        pendingDecision={pendingDecision}
        onClose={() => setPendingDecision(null)}
        onConfirm={() => void handleRespond()}
      />
    </div>
  );
}

function InviteCard({
  invite,
  onAccept,
  onReject
}: {
  invite: AthleteInvite;
  onAccept: () => void;
  onReject: () => void;
}) {
  const canRespond =
    invite.status === "INVITED" || invite.status === "PENDING_ACCEPTANCE";
  const coachName =
    invite.coach.publicName || invite.coach.displayName || "مربی QuestLine";

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-ql-card-title text-foreground">{coachName}</p>
          <p className="mt-1 text-ql-body text-secondary">
            {invite.sportDiscipline.nameFa}
          </p>
        </div>
        <Badge tone={statusTones[invite.status]}>
          {statusLabels[invite.status]}
        </Badge>
      </div>

      <p className="mt-3 text-ql-body text-secondary">
        قبول دعوت فقط رابطه را وارد مرحله تکمیل اطلاعات می‌کند.
      </p>
      {invite.status === "PENDING_SETUP" ? (
        <>
          <p className="mt-2 text-ql-body text-secondary">
            رابطه هنوز فعال نیست و مرحله تکمیل اطلاعات برای آماده‌سازی رابطه تمرینی است.
          </p>
          <div className="mt-4">
            <Link
              className="inline-flex min-h-control w-full items-center justify-center rounded-control bg-action px-card text-ql-body font-semibold text-white"
              href={`/athlete/relationships/${invite.id}/setup`}
            >
              تکمیل اطلاعات
            </Link>
          </div>
        </>
      ) : null}
      {invite.localDisplayName ? (
        <p className="mt-2 text-ql-meta text-muted">
          نام ثبت‌شده نزد مربی: {invite.localDisplayName}
        </p>
      ) : null}
      <p className="mt-2 text-ql-meta text-muted">
        {invite.invitedAt
          ? `تاریخ دعوت: ${formatDate(invite.invitedAt)}`
          : `تاریخ ثبت: ${formatDate(invite.createdAt)}`}
      </p>

      {canRespond ? (
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={onReject}>
            رد دعوت
          </Button>
          <Button onClick={onAccept}>قبول دعوت</Button>
        </div>
      ) : null}
    </Card>
  );
}

function ResponseModal({
  isSubmitting,
  onClose,
  onConfirm,
  pendingDecision
}: {
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: () => void;
  pendingDecision: PendingDecision;
}) {
  const isAccept = pendingDecision?.decision === "ACCEPTED";

  return (
    <Modal
      description={
        isAccept
          ? "بعد از قبول، رابطه وارد مرحله تکمیل اطلاعات می‌شود و هنوز فعال نیست."
          : "این دعوت رد می‌شود و دسترسی عملیاتی ایجاد نمی‌شود."
      }
      footer={
        <div className="grid grid-cols-2 gap-3">
          <Button disabled={isSubmitting} variant="secondary" onClick={onClose}>
            لغو
          </Button>
          <Button
            disabled={isSubmitting}
            variant={isAccept ? "primary" : "danger"}
            onClick={onConfirm}
          >
            {isAccept ? "قبول دعوت" : "رد دعوت"}
          </Button>
        </div>
      }
      open={Boolean(pendingDecision)}
      title={isAccept ? "قبول دعوت مربی" : "رد دعوت"}
    />
  );
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}
