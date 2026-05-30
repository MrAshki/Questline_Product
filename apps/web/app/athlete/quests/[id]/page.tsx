"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { RequireRole } from "../../../../components/auth";
import { AthleteAppShell } from "../../../../components/shells";
import {
  Badge,
  Button,
  Card,
  ErrorState,
  LoadingSkeleton,
  PageHeader
} from "../../../../components/ui";
import {
  acceptQuestTerms,
  getAthleteQuest,
  startQuestCheckout,
  type AthleteQuest,
  type CoachQuestStatus,
  type CoachQuestVisibility,
  type QuestParticipantPaymentStatus,
  type QuestParticipantSource,
  type QuestParticipantStatus
} from "../../../../lib/auth-client";

const questStatusLabels: Record<CoachQuestStatus, string> = {
  DRAFT: "پیش‌نویس",
  PUBLISHED: "منتشر شده",
  ACTIVE: "فعال",
  COMPLETED: "تکمیل‌شده",
  CLOSED: "بسته",
  CANCELLED: "لغو شده"
};

const questStatusTones: Record<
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
  INVITED: "دعوت کوئست",
  PENDING_PAYMENT: "در انتظار پرداخت",
  ACTIVE: "شرکت‌کننده فعال",
  PAUSED: "متوقف",
  COMPLETED: "تکمیل‌شده",
  CANCELLED: "لغو شده",
  REJECTED: "رد شده"
};

const paymentStatusLabels: Record<QuestParticipantPaymentStatus, string> = {
  PENDING: "در انتظار پرداخت",
  PAID: "پرداخت شده",
  WAIVED: "معاف از پرداخت",
  CANCELLED: "لغو شده"
};

const participantSourceLabels: Record<QuestParticipantSource, string> = {
  PUBLIC_REGISTRATION: "ثبت‌نام عمومی",
  PRIVATE_INVITE: "دعوت کوئست",
  COACH_ADDED: "افزوده شده توسط مربی"
};

export default function AthleteQuestDetailPage() {
  return (
    <AthleteAppShell title="جزئیات کوئست">
      <RequireRole allowedRoles={["ATHLETE"]}>
        {({ accessToken }) => (
          <AthleteQuestDetailContent accessToken={accessToken} />
        )}
      </RequireRole>
    </AthleteAppShell>
  );
}

function AthleteQuestDetailContent({ accessToken }: { accessToken: string }) {
  const params = useParams<{ id: string }>();
  const questId = params.id;
  const [quest, setQuest] = useState<AthleteQuest | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  async function loadQuest() {
    setIsLoading(true);
    setError("");

    try {
      setQuest(await getAthleteQuest(accessToken, questId));
    } catch (questError) {
      setError(
        questError instanceof Error
          ? readFriendlyError(questError.message)
          : "این کوئست در دسترس نیست یا دیگر قابل مشاهده نیست."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadQuest();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, questId]);

  const title = useMemo(() => quest?.title ?? "جزئیات کوئست", [quest]);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        kicker="کوئست"
        title={title}
        description="جزئیات کوئست و وضعیت شرکت‌کننده."
        action={
          <Link
            className="text-ql-body font-medium text-secondary"
            href="/athlete/quests"
          >
            بازگشت
          </Link>
        }
      />

      {isLoading ? <QuestDetailLoadingState /> : null}

      {!isLoading && error ? (
        <ErrorState
          action={<Button onClick={() => void loadQuest()}>تلاش دوباره</Button>}
          description={error}
          title="خطا"
        />
      ) : null}

      {!isLoading && !error && quest ? (
        <>
          <QuestOverviewCard quest={quest} />
          <QuestDescriptionCard quest={quest} />
          {quest.participant ? <ParticipantCard quest={quest} /> : null}
          <EnrollmentCard
            accessToken={accessToken}
            onReload={() => void loadQuest()}
            quest={quest}
          />
        </>
      ) : null}
    </div>
  );
}

function QuestOverviewCard({ quest }: { quest: AthleteQuest }) {
  return (
    <Card className="border-priority/10 bg-priority text-white shadow-surface">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-ql-meta text-white/68">
            {readVisibilityLabel(quest.visibility)}
          </p>
          <h2 className="mt-2 font-heading text-xl font-bold text-white">
            {quest.title}
          </h2>
          <p className="mt-1 text-ql-body text-white/72">
            {quest.sportDiscipline.nameFa}
          </p>
        </div>
        <Badge tone={questStatusTones[quest.status]}>
          {questStatusLabels[quest.status]}
        </Badge>
      </div>

      <div className="mt-5 grid gap-3">
        <CoachLinkLine quest={quest} />
        <DarkInfoLine label="زمان" value={formatDateRange(quest)} />
        <DarkInfoLine label="ظرفیت" value={readCapacity(quest)} />
        <DarkInfoLine label="قیمت" value={formatPrice(quest)} />
      </div>
    </Card>
  );
}

function QuestDescriptionCard({ quest }: { quest: AthleteQuest }) {
  return (
    <Card>
      <p className="text-ql-card-title text-foreground">توضیحات کوئست</p>
      {quest.summary ? (
        <p className="mt-2 text-ql-body font-medium text-foreground">
          {quest.summary}
        </p>
      ) : null}
      <p className="mt-2 whitespace-pre-line text-ql-body text-secondary">
        {quest.description || "توضیحی ثبت نشده است."}
      </p>
    </Card>
  );
}

function ParticipantCard({ quest }: { quest: AthleteQuest }) {
  const participant = quest.participant;

  if (!participant) {
    return null;
  }

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-ql-card-title text-foreground">
            دعوت/وضعیت شرکت‌کننده
          </p>
          <p className="mt-1 text-ql-meta text-secondary">
            {participantSourceLabels[participant.source]}
          </p>
        </div>
        <Badge tone="accent">{participantStatusLabels[participant.status]}</Badge>
      </div>

      <div className="mt-4 grid gap-2">
        <InfoLine
          label="پرداخت"
          value={paymentStatusLabels[participant.paymentStatus]}
        />
        {participant.invitedAt ? (
          <InfoLine label="دعوت" value={formatDate(participant.invitedAt)} />
        ) : null}
        {participant.activatedAt ? (
          <InfoLine label="فعال‌سازی" value={formatDate(participant.activatedAt)} />
        ) : null}
      </div>
    </Card>
  );
}

function EnrollmentCard({
  accessToken,
  onReload,
  quest
}: {
  accessToken: string;
  onReload: () => void;
  quest: AthleteQuest;
}) {
  const router = useRouter();
  const [isWorking, setIsWorking] = useState(false);
  const [enrollError, setEnrollError] = useState("");

  const participant = quest.participant;
  const isPaidQuest = Boolean(quest.priceAmount && quest.priceAmount !== "0");

  async function handleAcceptTerms() {
    setIsWorking(true);
    setEnrollError("");
    try {
      const result = await acceptQuestTerms(accessToken, quest.id);
      if (!result.paymentRequired) {
        setIsWorking(false);
        onReload();
        return;
      }
      const checkout = await startQuestCheckout(accessToken, quest.id);
      router.push(checkout.checkoutUrl);
    } catch (err) {
      setEnrollError(
        err instanceof Error
          ? readFriendlyEnrollmentError(err.message)
          : "مشکلی پیش آمد. دوباره تلاش کن."
      );
      setIsWorking(false);
    }
  }

  async function handleContinuePayment() {
    setIsWorking(true);
    setEnrollError("");
    try {
      const checkout = await startQuestCheckout(accessToken, quest.id);
      router.push(checkout.checkoutUrl);
    } catch (err) {
      setEnrollError(
        err instanceof Error
          ? readFriendlyEnrollmentError(err.message)
          : "مشکلی پیش آمد. دوباره تلاش کن."
      );
      setIsWorking(false);
    }
  }

  if (!participant || participant.status === "INVITED") {
    return (
      <Card>
        <p className="text-ql-card-title text-foreground">ثبت‌نام و پرداخت</p>
        <p className="mt-2 text-ql-body text-secondary">
          {isPaidQuest
            ? "برای شرکت در این کوئست، ابتدا شرایط را بپذیر و سپس پرداخت را کامل کن."
            : "برای شرکت در این کوئست، شرایط را بپذیر."}
        </p>
        {enrollError ? (
          <p className="mt-3 text-ql-meta text-danger">{enrollError}</p>
        ) : null}
        <Button
          className="mt-4 w-full"
          disabled={isWorking}
          onClick={() => void handleAcceptTerms()}
        >
          {isWorking
            ? "در حال پردازش..."
            : isPaidQuest
              ? "قبول شرایط و ادامه به پرداخت"
              : "قبول شرایط"}
        </Button>
      </Card>
    );
  }

  if (participant.status === "PENDING_PAYMENT") {
    return (
      <Card>
        <p className="text-ql-card-title text-foreground">پرداخت</p>
        <p className="mt-2 text-ql-body text-secondary">
          شرایط پذیرفته شده. برای فعال‌سازی شرکت در کوئست، پرداخت را تکمیل کن.
        </p>
        {enrollError ? (
          <p className="mt-3 text-ql-meta text-danger">{enrollError}</p>
        ) : null}
        <Button
          className="mt-4 w-full"
          disabled={isWorking}
          onClick={() => void handleContinuePayment()}
        >
          {isWorking ? "در حال پردازش..." : "ادامه به پرداخت"}
        </Button>
      </Card>
    );
  }

  if (participant.status === "ACTIVE") {
    return (
      <Card className="border-success/20 bg-success/5">
        <p className="text-ql-card-title text-success">فعال</p>
        <p className="mt-2 text-ql-body text-secondary">
          {participant.paymentStatus === "WAIVED"
            ? "شرکت در این کوئست فعال است (معاف از پرداخت)."
            : "شرکت در این کوئست فعال و پرداخت تکمیل شده است."}
        </p>
      </Card>
    );
  }

  if (participant.status === "CANCELLED" || participant.status === "REJECTED") {
    return (
      <Card className="border-border/70 bg-surface-soft opacity-80">
        <p className="text-ql-card-title text-foreground">ثبت‌نام</p>
        <p className="mt-2 text-ql-body text-secondary">
          {participant.status === "CANCELLED"
            ? "شرکت در این کوئست لغو شده است."
            : "درخواست شرکت در این کوئست رد شده است."}
        </p>
      </Card>
    );
  }

  return (
    <Card className="border-border/70 bg-surface-soft">
      <p className="text-ql-card-title text-foreground">وضعیت شرکت</p>
      <p className="mt-2 text-ql-body text-secondary">
        {participant.status === "COMPLETED"
          ? "این کوئست برای شما تکمیل شده است."
          : "شرکت در این کوئست موقتاً متوقف است."}
      </p>
    </Card>
  );
}

function readFriendlyEnrollmentError(message: string) {
  if (message.includes("capacity")) {
    return "ظرفیت این کوئست تکمیل شده است.";
  }
  if (message.includes("already paid")) {
    return "پرداخت این کوئست قبلاً انجام شده است.";
  }
  if (message.includes("Athlete profile")) {
    return "برای ادامه، پروفایل ورزشکار لازم است.";
  }
  if (message.includes("terms must be accepted")) {
    return "ابتدا باید شرایط کوئست را بپذیری.";
  }
  if (message.includes("Unauthorized")) {
    return "دوباره وارد حساب شو.";
  }
  return "مشکلی پیش آمد. دوباره تلاش کن.";
}

function InfoLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-control border border-border/70 bg-surface-soft px-3 py-2">
      <span className="text-ql-meta text-muted">{label}</span>
      <span className="text-left text-ql-body font-medium text-foreground">
        {value}
      </span>
    </div>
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

function CoachLinkLine({ quest }: { quest: AthleteQuest }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-2">
      <span className="text-ql-meta text-white/60">مربی</span>
      <Link
        className="min-w-0 truncate text-left text-ql-body font-medium text-white underline-offset-4 hover:underline"
        href={`/athlete/coaches/${quest.coach.id}`}
      >
        {readCoachName(quest)}
      </Link>
    </div>
  );
}

function QuestDetailLoadingState() {
  return (
    <div className="grid gap-3">
      <LoadingSkeleton />
      <LoadingSkeleton className="h-44 w-full" />
      <LoadingSkeleton className="h-32 w-full" />
    </div>
  );
}

function readVisibilityLabel(visibility: CoachQuestVisibility) {
  return visibility === "PUBLIC" ? "کوئست عمومی" : "کوئست خصوصی";
}

function readCoachName(quest: AthleteQuest) {
  return quest.coach.publicName || quest.coach.displayName || "مربی";
}

function readCapacity(quest: AthleteQuest) {
  return quest.capacity === null
    ? "نامحدود"
    : new Intl.NumberFormat("fa-IR").format(quest.capacity);
}

function formatDateRange(quest: AthleteQuest) {
  if (!quest.startsAt && !quest.endsAt) {
    return "زمان ثبت نشده";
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

function formatPrice(quest: AthleteQuest) {
  if (!quest.priceAmount || quest.priceAmount === "0") {
    return "رایگان/بدون قیمت ثبت‌شده";
  }

  return `${new Intl.NumberFormat("fa-IR").format(Number(quest.priceAmount))} ${quest.currencyCode}`;
}

function readFriendlyError(message: string) {
  if (message.includes("Unauthorized")) {
    return "برای مشاهده کوئست‌ها دوباره وارد حساب شو.";
  }

  if (message.includes("not found")) {
    return "این کوئست در دسترس نیست یا دیگر قابل مشاهده نیست.";
  }

  return "این کوئست در دسترس نیست یا دیگر قابل مشاهده نیست.";
}
