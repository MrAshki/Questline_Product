"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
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
  activateQuestParticipant,
  addQuestParticipant,
  cancelCoachQuest,
  cancelQuestParticipant,
  closeCoachQuest,
  getCoachQuest,
  getCoachVerificationStatus,
  listQuestParticipants,
  publishCoachQuest,
  type CoachQuest,
  type CoachQuestStatus,
  type CoachQuestVisibility,
  type CoachVerificationStatusResponse,
  type CreateQuestParticipantResponse,
  type QuestParticipant,
  type QuestParticipantPaymentStatus,
  type QuestParticipantStatus
} from "../../../../lib/auth-client";

type ParticipantForm = {
  phone: string;
  localDisplayName: string;
};

const statusLabels: Record<CoachQuestStatus, string> = {
  DRAFT: "پیش‌نویس",
  PUBLISHED: "منتشر شده",
  ACTIVE: "فعال",
  COMPLETED: "تکمیل‌شده",
  CLOSED: "بسته",
  CANCELLED: "لغو شده"
};

const statusTones: Record<
  CoachQuestStatus,
  "neutral" | "success" | "warning" | "danger" | "accent"
> = {
  DRAFT: "neutral",
  PUBLISHED: "accent",
  ACTIVE: "success",
  COMPLETED: "success",
  CLOSED: "neutral",
  CANCELLED: "danger"
};

const participantStatusLabels: Record<QuestParticipantStatus, string> = {
  INVITED: "دعوت شده",
  PENDING_PAYMENT: "در انتظار پرداخت",
  ACTIVE: "فعال",
  PAUSED: "متوقف",
  COMPLETED: "تکمیل‌شده",
  CANCELLED: "لغو شده",
  REJECTED: "رد شده"
};

const paymentStatusLabels: Record<QuestParticipantPaymentStatus, string> = {
  PENDING: "در انتظار",
  PAID: "پرداخت شده",
  WAIVED: "معاف",
  CANCELLED: "لغو شده"
};

const inviteStateLabels: Record<CreateQuestParticipantResponse["inviteState"], string> = {
  EXISTING_USER: "کاربر موجود",
  EXISTING_RELATIONSHIP: "رابطه فعال موجود",
  PHONE_ONLY_INVITE: "دعوت فقط با شماره"
};

export default function CoachQuestDetailPage() {
  return (
    <CoachAppShell maxWidth="mobile" title="جزئیات کوئست">
      <RequireRole allowedRoles={["COACH"]}>
        {({ accessToken }) => (
          <CoachQuestDetailContent accessToken={accessToken} />
        )}
      </RequireRole>
    </CoachAppShell>
  );
}

function CoachQuestDetailContent({ accessToken }: { accessToken: string }) {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const questId = params.id;
  const prefillPhone = searchParams.get("prefillPhone") ?? "";
  const [verification, setVerification] =
    useState<CoachVerificationStatusResponse | null>(null);
  const [quest, setQuest] = useState<CoachQuest | null>(null);
  const [participants, setParticipants] = useState<QuestParticipant[]>([]);
  const [form, setForm] = useState<ParticipantForm>({
    phone: prefillPhone,
    localDisplayName: ""
  });
  const [error, setError] = useState("");
  const [participantError, setParticipantError] = useState("");
  const [success, setSuccess] = useState("");
  const [inviteState, setInviteState] =
    useState<CreateQuestParticipantResponse["inviteState"] | null>(null);
  const [pendingAction, setPendingAction] = useState<
    "publish" | "close" | "cancel" | null
  >(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isParticipantSubmitting, setIsParticipantSubmitting] = useState(false);

  async function loadPage() {
    setIsLoading(true);
    setError("");

    try {
      const verificationResult = await getCoachVerificationStatus(accessToken);
      setVerification(verificationResult);

      if (verificationResult.verification.status !== "APPROVED") {
        setQuest(null);
        setParticipants([]);
        return;
      }

      const [questResult, participantsResult] = await Promise.all([
        getCoachQuest(accessToken, questId),
        listQuestParticipants(accessToken, questId)
      ]);

      setQuest(questResult);
      setParticipants(participantsResult.items);
      setForm((current) => ({
        ...current,
        phone: current.phone || prefillPhone
      }));
    } catch (pageError) {
      setError(
        pageError instanceof Error
          ? readFriendlyError(pageError.message)
          : "جزئیات کوئست دریافت نشد."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadPage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, questId]);

  async function refreshQuestAndParticipants() {
    const [questResult, participantsResult] = await Promise.all([
      getCoachQuest(accessToken, questId),
      listQuestParticipants(accessToken, questId)
    ]);

    setQuest(questResult);
    setParticipants(participantsResult.items);
  }

  async function submitLifecycleAction() {
    if (!quest || !pendingAction) {
      return;
    }

    setIsSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const updatedQuest =
        pendingAction === "publish"
          ? await publishCoachQuest(accessToken, quest.id)
          : pendingAction === "close"
            ? await closeCoachQuest(accessToken, quest.id)
            : await cancelCoachQuest(accessToken, quest.id);

      setQuest(updatedQuest);
      setPendingAction(null);
      setSuccess(readLifecycleSuccess(pendingAction));
    } catch (actionError) {
      setError(
        actionError instanceof Error
          ? readActionError(actionError.message)
          : "تغییر وضعیت کوئست انجام نشد."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleAddParticipant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!quest || !form.phone.trim()) {
      setParticipantError("شماره موبایل لازم است.");
      return;
    }

    setIsParticipantSubmitting(true);
    setParticipantError("");
    setSuccess("");
    setInviteState(null);

    try {
      const result = await addQuestParticipant(accessToken, quest.id, {
        phone: form.phone.trim(),
        localDisplayName: form.localDisplayName.trim() || undefined
      });

      setInviteState(result.inviteState);
      setForm({ phone: "", localDisplayName: "" });
      await refreshQuestAndParticipants();
      setSuccess("شرکت‌کننده به کوئست اضافه شد.");
    } catch (addError) {
      setParticipantError(
        addError instanceof Error
          ? readParticipantError(addError.message)
          : "افزودن شرکت‌کننده انجام نشد."
      );
    } finally {
      setIsParticipantSubmitting(false);
    }
  }

  async function handleParticipantAction(
    participant: QuestParticipant,
    action: "activate" | "cancel"
  ) {
    if (!quest) {
      return;
    }

    setIsParticipantSubmitting(true);
    setParticipantError("");
    setSuccess("");

    try {
      if (action === "activate") {
        await activateQuestParticipant(accessToken, quest.id, participant.id);
        setSuccess("شرکت‌کننده فعال شد.");
      } else {
        await cancelQuestParticipant(accessToken, quest.id, participant.id);
        setSuccess("شرکت‌کننده لغو شد.");
      }

      await refreshQuestAndParticipants();
    } catch (participantActionError) {
      setParticipantError(
        participantActionError instanceof Error
          ? readParticipantError(participantActionError.message)
          : "تغییر وضعیت شرکت‌کننده انجام نشد."
      );
    } finally {
      setIsParticipantSubmitting(false);
    }
  }

  const isApproved = verification?.verification.status === "APPROVED";

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        kicker="کوئست‌ساز"
        title={quest?.title || "جزئیات کوئست"}
        description="مدیریت وضعیت کوئست و شرکت‌کننده‌ها."
        action={
          <Link className="text-ql-body font-medium text-secondary" href="/coach/quests">
            بازگشت
          </Link>
        }
      />

      {success ? (
        <Toast description={success} title="ثبت شد" tone="success" />
      ) : null}

      {isLoading ? (
        <div className="grid gap-3">
          <LoadingSkeleton />
          <LoadingSkeleton className="h-44 w-full" />
          <LoadingSkeleton className="h-32 w-full" />
        </div>
      ) : null}

      {!isLoading && error && !quest ? (
        <ErrorState
          action={<Button onClick={() => void loadPage()}>تلاش دوباره</Button>}
          description={error}
          title="خطا"
        />
      ) : null}

      {!isLoading && !error && verification && !isApproved ? (
        <VerificationLockedState verification={verification} />
      ) : null}

      {!isLoading && isApproved && quest ? (
        <>
          {error ? <Toast description={error} title="خطا" tone="danger" /> : null}
          <QuestOverviewCard quest={quest} />
          <LifecycleActionsCard quest={quest} onAction={setPendingAction} />
          <ParticipantsCard
            form={form}
            inviteState={inviteState}
            isSubmitting={isParticipantSubmitting}
            participants={participants}
            participantError={participantError}
            quest={quest}
            onAction={(participant, action) =>
              void handleParticipantAction(participant, action)
            }
            onChange={setForm}
            onSubmit={handleAddParticipant}
          />
          <FutureCards />
        </>
      ) : null}

      <Modal
        description={readLifecycleDescription(pendingAction)}
        footer={
          <div className="grid grid-cols-2 gap-3">
            <Button
              disabled={isSubmitting}
              variant="secondary"
              onClick={() => setPendingAction(null)}
            >
              انصراف
            </Button>
            <Button
              disabled={isSubmitting}
              variant={pendingAction === "cancel" ? "danger" : "primary"}
              onClick={() => void submitLifecycleAction()}
            >
              {isSubmitting ? "در حال ثبت..." : readLifecycleLabel(pendingAction)}
            </Button>
          </div>
        }
        open={Boolean(pendingAction)}
        title={readLifecycleTitle(pendingAction)}
      />
    </div>
  );
}

function QuestOverviewCard({ quest }: { quest: CoachQuest }) {
  return (
    <Card className="border-priority/10 bg-priority text-white shadow-surface">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-ql-meta text-white/68">{readVisibilityLabel(quest.visibility)}</p>
          <h2 className="mt-2 font-heading text-xl font-bold text-white">
            {quest.title}
          </h2>
          <p className="mt-1 text-ql-body text-white/72">
            {quest.sportDiscipline.nameFa}
          </p>
        </div>
        <Badge tone={statusTones[quest.status]}>
          {statusLabels[quest.status]}
        </Badge>
      </div>

      <div className="mt-5 grid gap-3">
        <DarkInfoLine label="ظرفیت" value={readCapacity(quest)} />
        <DarkInfoLine
          label="شرکت‌کننده فعال"
          value={toPersianNumber(quest.activeParticipantCount)}
        />
        <DarkInfoLine label="قیمت" value={formatPrice(quest)} />
        <DarkInfoLine label="زمان" value={formatDateRange(quest)} />
        <DarkInfoLine label="محل" value={quest.locationText || "ثبت نشده"} />
      </div>

      {quest.summary || quest.description ? (
        <p className="mt-4 whitespace-pre-line rounded-control bg-white/8 p-3 text-ql-body text-white/78">
          {quest.summary || quest.description}
        </p>
      ) : null}
    </Card>
  );
}

function LifecycleActionsCard({
  onAction,
  quest
}: {
  onAction: (action: "publish" | "close" | "cancel") => void;
  quest: CoachQuest;
}) {
  const actions = readLifecycleActions(quest.status);

  return (
    <Card>
      <p className="text-ql-card-title text-foreground">وضعیت کوئست</p>
      {actions.length ? (
        <div className="mt-4 grid gap-2">
          {actions.map((action) => (
            <Button
              key={action}
              variant={action === "cancel" ? "danger" : "secondary"}
              onClick={() => onAction(action)}
            >
              {readLifecycleLabel(action)}
            </Button>
          ))}
        </div>
      ) : (
        <p className="mt-3 rounded-control border border-border bg-surface-soft px-3 py-2 text-ql-body text-secondary">
          این وضعیت نهایی است و تغییر دستی دیگری ندارد.
        </p>
      )}
    </Card>
  );
}

function ParticipantsCard({
  form,
  inviteState,
  isSubmitting,
  onAction,
  onChange,
  onSubmit,
  participantError,
  participants,
  quest
}: {
  form: ParticipantForm;
  inviteState: CreateQuestParticipantResponse["inviteState"] | null;
  isSubmitting: boolean;
  onAction: (participant: QuestParticipant, action: "activate" | "cancel") => void;
  onChange: (form: ParticipantForm) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  participantError: string;
  participants: QuestParticipant[];
  quest: CoachQuest;
}) {
  const isTerminal =
    quest.status === "CLOSED" ||
    quest.status === "CANCELLED" ||
    quest.status === "COMPLETED";

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-ql-card-title text-foreground">شرکت‌کننده‌ها</p>
          <p className="mt-1 text-ql-body text-secondary">
            فعلا پیامک یا اعلان ارسال نمی‌شود؛ این فقط متادیتای دعوت است.
          </p>
        </div>
        <Badge tone="success">
          {toPersianNumber(quest.activeParticipantCount)} فعال
        </Badge>
      </div>

      {participantError ? (
        <Toast
          className="mt-3"
          description={participantError}
          title="خطا"
          tone="danger"
        />
      ) : null}

      {inviteState ? (
        <Toast
          className="mt-3"
          description={inviteStateLabels[inviteState]}
          title="دعوت ثبت شد"
          tone="success"
        />
      ) : null}

      <form className="mt-4 grid gap-3" onSubmit={onSubmit}>
        <Input
          dir="ltr"
          disabled={isTerminal}
          inputMode="tel"
          placeholder="شماره موبایل"
          value={form.phone}
          onChange={(event) =>
            onChange({ ...form, phone: event.target.value })
          }
        />
        <Input
          disabled={isTerminal}
          placeholder="نام نمایشی اختیاری"
          value={form.localDisplayName}
          onChange={(event) =>
            onChange({ ...form, localDisplayName: event.target.value })
          }
        />
        <Button disabled={isSubmitting || isTerminal} type="submit">
          {isSubmitting ? "در حال افزودن..." : "افزودن شرکت‌کننده"}
        </Button>
      </form>

      <div className="mt-4 grid gap-3">
        {participants.length ? (
          participants.map((participant) => (
            <ParticipantItem
              isSubmitting={isSubmitting}
              key={participant.id}
              participant={participant}
              quest={quest}
              onAction={onAction}
            />
          ))
        ) : (
          <p className="rounded-control border border-border bg-surface-soft px-3 py-3 text-center text-ql-body text-secondary">
            شرکت‌کننده‌ای ثبت نشده است.
          </p>
        )}
      </div>
    </Card>
  );
}

function ParticipantItem({
  isSubmitting,
  onAction,
  participant,
  quest
}: {
  isSubmitting: boolean;
  onAction: (participant: QuestParticipant, action: "activate" | "cancel") => void;
  participant: QuestParticipant;
  quest: CoachQuest;
}) {
  const isTerminalQuest =
    quest.status === "CLOSED" ||
    quest.status === "CANCELLED" ||
    quest.status === "COMPLETED";
  const canActivate = !isTerminalQuest && participant.status !== "ACTIVE";
  const canCancel =
    !isTerminalQuest &&
    participant.status !== "CANCELLED" &&
    participant.status !== "REJECTED";

  return (
    <div className="rounded-control border border-border/70 bg-surface-soft p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-ql-body font-semibold text-foreground">
            {participant.localDisplayName ||
              participant.athleteUser?.displayName ||
              participant.athleteProfile?.publicName ||
              "شرکت‌کننده"}
          </p>
          <p className="mt-1 text-ql-meta text-secondary" dir="ltr">
            {participant.phone}
          </p>
        </div>
        <Badge tone={participant.status === "ACTIVE" ? "success" : "warning"}>
          {participantStatusLabels[participant.status]}
        </Badge>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Badge tone="neutral">{paymentStatusLabels[participant.paymentStatus]}</Badge>
        {participant.relationship ? (
          <Badge tone="accent">رابطه فعال</Badge>
        ) : participant.athleteUser ? (
          <Badge tone="neutral">کاربر موجود</Badge>
        ) : (
          <Badge tone="neutral">فقط شماره</Badge>
        )}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button
          disabled={!canActivate || isSubmitting}
          size="sm"
          variant="secondary"
          onClick={() => onAction(participant, "activate")}
        >
          فعال‌سازی آزمایشی
        </Button>
        <Button
          disabled={!canCancel || isSubmitting}
          size="sm"
          variant="danger"
          onClick={() => onAction(participant, "cancel")}
        >
          لغو
        </Button>
      </div>
    </div>
  );
}

function FutureCards() {
  return (
    <section className="grid gap-3">
      {[
        {
          title: "جلسه‌های کوئست",
          description: "ساخت جلسه از روی کوئست در مرحله بعد فعال می‌شود."
        },
        {
          title: "حضور گروهی",
          description: "حضور و غیاب گروهی هنوز فعال نیست."
        }
      ].map((card) => (
        <Card className="border-border/70 bg-surface-soft opacity-75" key={card.title}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-ql-card-title text-foreground">{card.title}</p>
              <p className="mt-2 text-ql-body text-secondary">
                {card.description}
              </p>
            </div>
            <Badge tone="neutral">غیرفعال</Badge>
          </div>
        </Card>
      ))}
    </section>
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
          : "برای مدیریت کوئست، حساب مربی باید تایید شده باشد."
      }
      title="کوئست‌ساز پس از تایید مربی فعال می‌شود."
    />
  );
}

function DarkInfoLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-2 last:border-b-0 last:pb-0">
      <span className="text-ql-meta text-white/60">{label}</span>
      <span className="text-left text-ql-body font-medium text-white">
        {value}
      </span>
    </div>
  );
}

function readLifecycleActions(
  status: CoachQuestStatus
): Array<"publish" | "close" | "cancel"> {
  if (status === "DRAFT") {
    return ["publish", "cancel"];
  }

  if (status === "PUBLISHED" || status === "ACTIVE") {
    return ["close", "cancel"];
  }

  return [];
}

function readLifecycleLabel(action: "publish" | "close" | "cancel" | null) {
  if (action === "publish") {
    return "انتشار";
  }

  if (action === "close") {
    return "بستن";
  }

  if (action === "cancel") {
    return "لغو کوئست";
  }

  return "ثبت";
}

function readLifecycleTitle(action: "publish" | "close" | "cancel" | null) {
  return action ? `${readLifecycleLabel(action)} کوئست` : "";
}

function readLifecycleDescription(action: "publish" | "close" | "cancel" | null) {
  if (action === "publish") {
    return "با انتشار، کوئست برای مدیریت شرکت‌کننده‌ها آماده می‌شود.";
  }

  if (action === "close") {
    return "بعد از بستن کوئست، افزودن یا تغییر شرکت‌کننده‌ها متوقف می‌شود.";
  }

  if (action === "cancel") {
    return "لغو کوئست وضعیت آن را نهایی می‌کند و این کار برای جریان فعلی برگشت ندارد.";
  }

  return "";
}

function readLifecycleSuccess(action: "publish" | "close" | "cancel") {
  if (action === "publish") {
    return "کوئست منتشر شد.";
  }

  if (action === "close") {
    return "کوئست بسته شد.";
  }

  return "کوئست لغو شد.";
}

function readVisibilityLabel(visibility: CoachQuestVisibility) {
  return visibility === "PUBLIC" ? "کوئست عمومی" : "کوئست خصوصی";
}

function readCapacity(quest: CoachQuest) {
  return quest.capacity === null ? "نامحدود" : toPersianNumber(quest.capacity);
}

function formatPrice(quest: CoachQuest) {
  if (!quest.priceAmount || quest.priceAmount === "0") {
    return "رایگان";
  }

  return `${toPersianNumber(Number(quest.priceAmount))} ${quest.currencyCode}`;
}

function formatDateRange(quest: CoachQuest) {
  if (!quest.startsAt && !quest.endsAt) {
    return "ثبت نشده";
  }

  if (quest.startsAt && quest.endsAt) {
    return `${formatDate(quest.startsAt)} تا ${formatDate(quest.endsAt)}`;
  }

  return formatDate(quest.startsAt ?? quest.endsAt ?? "");
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium"
  }).format(new Date(value));
}

function toPersianNumber(value: number) {
  return new Intl.NumberFormat("fa-IR", {
    maximumFractionDigits: 0
  }).format(value);
}

function readFriendlyError(message: string) {
  if (message.includes("Unauthorized")) {
    return "برای مشاهده کوئست دوباره وارد حساب شو.";
  }

  if (message.includes("not found")) {
    return "کوئست پیدا نشد یا به این حساب تعلق ندارد.";
  }

  return "جزئیات کوئست دریافت نشد. دوباره تلاش کن.";
}

function readActionError(message: string) {
  if (message.includes("summary") || message.includes("description")) {
    return "برای انتشار، خلاصه یا جزئیات کوئست لازم است.";
  }

  if (message.includes("capacity")) {
    return "ظرفیت کوئست برای این تغییر وضعیت معتبر نیست.";
  }

  if (message.includes("draft") || message.includes("status")) {
    return "تغییر وضعیت این کوئست مجاز نیست.";
  }

  return "تغییر وضعیت کوئست انجام نشد.";
}

function readParticipantError(message: string) {
  if (message.includes("already exists")) {
    return "برای این شماره، شرکت‌کننده باز در همین کوئست وجود دارد.";
  }

  if (message.includes("capacity")) {
    return "ظرفیت کوئست تکمیل شده است.";
  }

  if (message.includes("status")) {
    return "تغییر وضعیت شرکت‌کننده در این مرحله مجاز نیست.";
  }

  return "عملیات شرکت‌کننده انجام نشد. دوباره تلاش کن.";
}
