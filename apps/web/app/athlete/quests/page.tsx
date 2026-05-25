"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { RequireRole } from "../../../components/auth";
import { AthleteAppShell } from "../../../components/shells";
import {
  Badge,
  Button,
  Card,
  ErrorState,
  LoadingSkeleton,
  PageHeader
} from "../../../components/ui";
import {
  listAthleteQuests,
  type AthleteQuest,
  type AthleteQuestListResponse,
  type CoachQuestStatus,
  type CoachQuestVisibility,
  type QuestParticipantPaymentStatus,
  type QuestParticipantStatus
} from "../../../lib/auth-client";

type VisibilityFilter = "ALL" | CoachQuestVisibility;

const visibilityFilters: Array<{ value: VisibilityFilter; label: string }> = [
  { value: "ALL", label: "همه" },
  { value: "PUBLIC", label: "عمومی" },
  { value: "PRIVATE", label: "خصوصی" }
];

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
  PENDING: "پرداخت در انتظار",
  PAID: "پرداخت شده",
  WAIVED: "معاف از پرداخت",
  CANCELLED: "پرداخت لغو شده"
};

export default function AthleteQuestsPage() {
  return (
    <AthleteAppShell title="کوئست‌ها و دعوت‌ها">
      <RequireRole allowedRoles={["ATHLETE"]}>
        {({ accessToken }) => <AthleteQuestsContent accessToken={accessToken} />}
      </RequireRole>
    </AthleteAppShell>
  );
}

function AthleteQuestsContent({ accessToken }: { accessToken: string }) {
  const [data, setData] = useState<AthleteQuestListResponse | null>(null);
  const [visibilityFilter, setVisibilityFilter] =
    useState<VisibilityFilter>("ALL");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  async function loadQuests() {
    setIsLoading(true);
    setError("");

    try {
      setData(await listAthleteQuests(accessToken, { limit: 50 }));
    } catch (questsError) {
      setError(
        questsError instanceof Error
          ? readFriendlyError(questsError.message)
          : "کوئست‌ها دریافت نشدند."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadQuests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  const visibleQuests = useMemo(() => {
    const items = data?.items ?? [];

    if (visibilityFilter === "ALL") {
      return items;
    }

    return items.filter((quest) => quest.visibility === visibilityFilter);
  }, [data?.items, visibilityFilter]);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        kicker="وضعیت کوئست"
        title="کوئست‌ها و دعوت‌ها"
        description="اینجا وضعیت کوئست‌هایی را می‌بینی که به تو مربوط هستند؛ دعوت‌ها، پرداخت‌های در انتظار، کوئست‌های فعال و سوابق."
      />

      {isLoading ? <QuestListLoadingState /> : null}

      {!isLoading && error ? (
        <ErrorState
          action={<Button onClick={() => void loadQuests()}>تلاش دوباره</Button>}
          description={error}
          title="خطا"
        />
      ) : null}

      {!isLoading && !error ? (
        <>
          <VisibilityFilterTabs
            activeValue={visibilityFilter}
            onChange={setVisibilityFilter}
          />

          {visibleQuests.length ? (
            <section className="grid gap-3">
              {visibleQuests.map((quest) => (
                <QuestCard key={quest.id} quest={quest} />
              ))}
            </section>
          ) : (
            <Card className="bg-surface-soft text-center">
              <p className="text-ql-card-title text-foreground">
                فعلاً کوئستی برای نمایش وجود ندارد.
              </p>
            </Card>
          )}
        </>
      ) : null}
    </div>
  );
}

function VisibilityFilterTabs({
  activeValue,
  onChange
}: {
  activeValue: VisibilityFilter;
  onChange: (value: VisibilityFilter) => void;
}) {
  return (
    <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist">
      {visibilityFilters.map((filter) => (
        <button
          aria-selected={activeValue === filter.value}
          className={[
            "min-h-9 shrink-0 rounded-full border px-3 text-ql-meta font-semibold shadow-soft transition-colors",
            activeValue === filter.value
              ? "border-action bg-action text-white"
              : "border-border bg-white text-secondary"
          ].join(" ")}
          key={filter.value}
          onClick={() => onChange(filter.value)}
          role="tab"
          type="button"
        >
          {filter.label}
        </button>
      ))}
    </div>
  );
}

function QuestCard({ quest }: { quest: AthleteQuest }) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-ql-card-title text-foreground">{quest.title}</p>
          <p className="mt-1 text-ql-meta text-secondary">
            {quest.sportDiscipline.nameFa} ·{" "}
            <Link
              className="font-semibold text-accent underline-offset-4 hover:underline"
              href={`/athlete/coaches/${quest.coach.id}`}
            >
              {readCoachName(quest)}
            </Link>
          </p>
        </div>
        <Badge tone={questStatusTones[quest.status]}>
          {questStatusLabels[quest.status]}
        </Badge>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <Badge tone="neutral">{readVisibilityLabel(quest.visibility)}</Badge>
        {quest.participant ? (
          <>
            <Badge tone="accent">
              {participantStatusLabels[quest.participant.status]}
            </Badge>
            <Badge tone="neutral">
              {paymentStatusLabels[quest.participant.paymentStatus]}
            </Badge>
          </>
        ) : null}
      </div>

      <div className="mt-3 grid gap-2 rounded-control border border-border/70 bg-surface-soft px-3 py-2">
        <InfoRow label="زمان" value={formatDateRange(quest)} />
        <InfoRow label="قیمت" value={formatPrice(quest)} />
      </div>

      {quest.summary ? (
        <p className="mt-3 line-clamp-2 text-ql-body text-secondary">
          {quest.summary}
        </p>
      ) : null}

      <div className="mt-3 flex justify-end">
        <Link
          className="inline-flex min-h-10 items-center justify-center rounded-control bg-action px-4 text-ql-meta font-semibold text-white shadow-soft"
          href={`/athlete/quests/${quest.id}`}
        >
          مشاهده جزئیات
        </Link>
      </div>
    </Card>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-ql-meta text-muted">{label}</span>
      <span className="text-left text-ql-body font-medium text-foreground">
        {value}
      </span>
    </div>
  );
}

function QuestListLoadingState() {
  return (
    <div className="grid gap-3">
      <LoadingSkeleton className="h-9 w-full" />
      <LoadingSkeleton className="h-36 w-full" />
      <LoadingSkeleton className="h-36 w-full" />
    </div>
  );
}

function readVisibilityLabel(visibility: CoachQuestVisibility) {
  return visibility === "PUBLIC" ? "کوئست عمومی" : "کوئست خصوصی";
}

function readCoachName(quest: AthleteQuest) {
  return quest.coach.publicName || quest.coach.displayName || "مربی";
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

  return "کوئست‌ها دریافت نشدند.";
}
