"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { RequireRole } from "../../../components/auth";
import { ProfileAvatar } from "../../../components/profile/ProfileAvatar";
import { CoachAppShell } from "../../../components/shells";
import {
  Badge,
  Button,
  Card,
  ErrorState,
  LoadingSkeleton,
  StatusBadge
} from "../../../components/ui";
import {
  getCoachVerificationStatus,
  getFollowSummary,
  getMyCoachProfile,
  listCoachAthletes,
  listCoachQuests,
  type CoachVerificationStatus,
  type CoachVerificationStatusResponse,
  type OwnCoachProfile
} from "../../../lib/auth-client";

type ProfileTab = "activity" | "quests" | "trust";

type ProfileStats = {
  athletes: number | null;
  followers: number | null;
  following: number | null;
  quests: number | null;
};

type TrustSnapshot = {
  disciplines: string[];
  status: CoachVerificationStatus | null;
};

const emptyStats: ProfileStats = {
  athletes: null,
  followers: null,
  following: null,
  quests: null
};

const verificationLabels: Record<CoachVerificationStatus, string> = {
  DRAFT: "تکمیل نشده",
  PENDING_REVIEW: "در انتظار بررسی",
  NEEDS_MORE_INFO: "نیاز به تکمیل",
  APPROVED: "تایید شده",
  REJECTED: "رد شده",
  SUSPENDED: "تعلیق شده"
};

export default function CoachProfilePage() {
  return (
    <CoachAppShell title="پروفایل مربی">
      <RequireRole allowedRoles={["COACH"]}>
        {({ accessToken }) => <CoachProfileContent accessToken={accessToken} />}
      </RequireRole>
    </CoachAppShell>
  );
}

function CoachProfileContent({ accessToken }: { accessToken: string }) {
  const [activeTab, setActiveTab] = useState<ProfileTab>("activity");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [profile, setProfile] = useState<OwnCoachProfile | null>(null);
  const [stats, setStats] = useState<ProfileStats>(emptyStats);
  const [trust, setTrust] = useState<TrustSnapshot>({
    disciplines: [],
    status: null
  });

  async function loadProfile() {
    setIsLoading(true);
    setError("");

    const [
      profileResult,
      followResult,
      athletesResult,
      questsResult,
      verificationResult
    ] = await Promise.allSettled([
      getMyCoachProfile(accessToken),
      getFollowSummary(accessToken),
      listCoachAthletes(accessToken, { page: 1, limit: 1 }),
      listCoachQuests(accessToken, { page: 1, limit: 1 }),
      getCoachVerificationStatus(accessToken)
    ]);

    if (profileResult.status === "rejected") {
      setError(
        profileResult.reason instanceof Error
          ? profileResult.reason.message
          : "بارگذاری پروفایل انجام نشد."
      );
      setIsLoading(false);
      return;
    }

    setProfile(profileResult.value);
    setStats({
      athletes:
        athletesResult.status === "fulfilled" ? athletesResult.value.total : null,
      followers:
        followResult.status === "fulfilled"
          ? followResult.value.followersAccepted
          : null,
      following:
        followResult.status === "fulfilled"
          ? followResult.value.followingAccepted
          : null,
      quests: questsResult.status === "fulfilled" ? questsResult.value.total : null
    });
    setTrust(readTrustSnapshot(verificationResult));
    setIsLoading(false);
  }

  useEffect(() => {
    void loadProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  return (
    <div className="flex flex-1 flex-col gap-3" dir="rtl">
      {isLoading ? <ProfileLoadingState /> : null}

      {!isLoading && error ? (
        <ErrorState
          action={<Button onClick={() => void loadProfile()}>تلاش دوباره</Button>}
          description={error}
          title="خطا در بارگذاری"
        />
      ) : null}

      {!isLoading && !error && profile ? (
        <ProfileHub
          activeTab={activeTab}
          profile={profile}
          stats={stats}
          trust={trust}
          onTabChange={setActiveTab}
        />
      ) : null}
    </div>
  );
}

function ProfileHub({
  activeTab,
  onTabChange,
  profile,
  stats,
  trust
}: {
  activeTab: ProfileTab;
  onTabChange: (tab: ProfileTab) => void;
  profile: OwnCoachProfile;
  stats: ProfileStats;
  trust: TrustSnapshot;
}) {
  const displayName = readDisplayName(profile);
  const isVerified = trust.status === "APPROVED";
  const city = profile.city?.trim() || "شهر ثبت نشده";
  const bio = profile.bio?.trim() || "معرفی کوتاه هنوز ثبت نشده.";
  const sportSummary = trust.disciplines.length
    ? trust.disciplines.slice(0, 2).join("، ")
    : "رشته ثبت نشده";

  return (
    <>
      <section className="grid gap-3 border-b border-border/70 pb-3">
        <div className="flex items-center gap-4">
          <div className="relative shrink-0">
            <ProfileAvatar
              avatarUrl={profile.avatarUrl}
              imageAlt="تصویر پروفایل مربی"
              name={displayName}
              size="lg"
            />
            {isVerified ? <VerifiedCheckBadge /> : null}
          </div>

          <StatsRow stats={stats} />
        </div>

        <div className="grid gap-2 text-right">
          <div className="flex flex-wrap items-center justify-start gap-2">
            <h1 className="min-w-0 flex-1 truncate font-heading text-lg font-bold text-foreground">
              {displayName}
            </h1>
            <TrustBadge status={trust.status} />
            <Badge
              className="shrink-0"
              tone={profile.profileVisibility === "PUBLIC" ? "success" : "neutral"}
            >
              {profile.profileVisibility === "PUBLIC" ? "عمومی" : "خصوصی"}
            </Badge>
          </div>
          <p className="truncate text-ql-body text-secondary">
            {city} · {sportSummary}
          </p>
          <p className="line-clamp-2 text-ql-body leading-6 text-secondary">{bio}</p>
        </div>
      </section>

      <ProfileTabs activeTab={activeTab} onTabChange={onTabChange} />
      <ProfileTabPanel
        activeTab={activeTab}
        city={city}
        profile={profile}
        stats={stats}
        trust={trust}
      />
    </>
  );
}

function StatsRow({ stats }: { stats: ProfileStats }) {
  return (
    <div className="grid min-w-0 flex-1 grid-cols-4 gap-1">
      <StatItem label="کوئست‌ها" value={stats.quests} />
      <StatItem label="دنبال‌کننده" value={stats.followers} />
      <StatItem label="دنبال‌شونده" value={stats.following} />
      <StatItem label="ورزشکاران" value={stats.athletes} />
    </div>
  );
}

function StatItem({ label, value }: { label: string; value: number | null }) {
  return (
    <div className="min-w-0 px-0.5 py-1 text-center">
      <p
        className="font-heading text-base font-bold text-foreground"
        dir={value === null ? "rtl" : "ltr"}
      >
        {value === null ? "-" : toPersianNumber(value)}
      </p>
      <p className="mt-0.5 truncate text-[10px] font-semibold leading-4 text-secondary">
        {label}
      </p>
    </div>
  );
}

function ProfileTabs({
  activeTab,
  onTabChange
}: {
  activeTab: ProfileTab;
  onTabChange: (tab: ProfileTab) => void;
}) {
  const tabs: Array<{ value: ProfileTab; label: string }> = [
    { value: "activity", label: "فعالیت" },
    { value: "quests", label: "کوئست‌ها" },
    { value: "trust", label: "اعتماد" }
  ];

  return (
    <div className="grid grid-cols-3 border-b border-border/80" role="tablist">
      {tabs.map((tab) => (
        <button
          aria-selected={activeTab === tab.value}
          className="relative min-h-10 text-ql-meta font-semibold text-secondary transition-colors aria-selected:text-foreground"
          key={tab.value}
          role="tab"
          type="button"
          onClick={() => onTabChange(tab.value)}
        >
          {tab.label}
          {activeTab === tab.value ? (
            <span className="absolute inset-x-4 bottom-0 h-0.5 rounded-full bg-accent" />
          ) : null}
        </button>
      ))}
    </div>
  );
}

function ProfileTabPanel({
  activeTab,
  city,
  profile,
  stats,
  trust
}: {
  activeTab: ProfileTab;
  city: string;
  profile: OwnCoachProfile;
  stats: ProfileStats;
  trust: TrustSnapshot;
}) {
  if (activeTab === "quests") {
    return (
      <Card className="rounded-[1.25rem] border-border/80 p-3 shadow-none">
        <SectionHeader
          action={<InlineLink href="/coach/quests">مشاهده کوئست‌ها</InlineLink>}
          title="کوئست‌های مربی"
        />
        <p className="mt-2 text-ql-body leading-6 text-secondary">
          {stats.quests === null
            ? "آمار کوئست‌ها فعلا در دسترس نیست."
            : stats.quests > 0
              ? `${toPersianNumber(stats.quests)} کوئست ثبت شده داری.`
              : "هنوز کوئستی ثبت نشده."}
        </p>
      </Card>
    );
  }

  if (activeTab === "trust") {
    return (
      <Card className="grid gap-3 rounded-[1.25rem] border-border/80 p-3 shadow-none">
        <SectionHeader
          action={<InlineLink href="/coach/verification">احراز هویت</InlineLink>}
          title="اعتماد و تایید"
        />
        <InfoRow
          label="وضعیت"
          value={trust.status ? verificationLabels[trust.status] : "نامشخص"}
        />
        <InfoRow
          label="رشته‌ها"
          value={
            trust.disciplines.length
              ? trust.disciplines.join("، ")
              : "رشته‌ای نمایش داده نمی‌شود."
          }
        />
      </Card>
    );
  }

  return (
    <Card className="grid gap-3 rounded-[1.25rem] border-border/80 p-3 shadow-none">
      <SectionHeader title="فعالیت پروفایل" />
      <InfoRow
        label="نمایش"
        value={profile.profileVisibility === "PUBLIC" ? "عمومی" : "خصوصی"}
      />
      <InfoRow label="شهر" value={city} />
      <InfoRow
        label="وضعیت"
        value="این بخش فقط خلاصه عملیاتی پروفایل را نشان می‌دهد."
      />
    </Card>
  );
}

function SectionHeader({
  action,
  title
}: {
  action?: ReactNode;
  title: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      {action ? <div className="shrink-0">{action}</div> : <span />}
      <h2 className="text-ql-body font-bold text-foreground">{title}</h2>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3 border-t border-border/70 pt-2 first:border-t-0 first:pt-0">
      <p className="max-w-[70%] text-left text-ql-body leading-6 text-secondary">
        {value}
      </p>
      <p className="shrink-0 text-ql-meta font-semibold text-muted">{label}</p>
    </div>
  );
}

function InlineLink({ children, href }: { children: ReactNode; href: string }) {
  return (
    <Link
      className="inline-flex min-h-8 items-center rounded-control border border-border bg-surface px-3 text-ql-meta font-semibold text-secondary"
      href={href}
    >
      {children}
    </Link>
  );
}

function TrustBadge({ status }: { status: CoachVerificationStatus | null }) {
  if (!status) {
    return <Badge tone="neutral">اعتماد نامشخص</Badge>;
  }

  if (status === "APPROVED") {
    return <StatusBadge status="approved">تایید شده</StatusBadge>;
  }

  if (status === "REJECTED" || status === "SUSPENDED") {
    return <StatusBadge status="rejected">{verificationLabels[status]}</StatusBadge>;
  }

  return <StatusBadge status="pending">{verificationLabels[status]}</StatusBadge>;
}

function VerifiedCheckBadge() {
  return (
    <span
      aria-label="حساب تایید شده"
      className="absolute bottom-1 left-1 grid size-5 place-items-center rounded-full bg-blue-600 text-white ring-2 ring-white"
      title="حساب تایید شده"
    >
      <svg aria-hidden="true" className="size-3" fill="none" viewBox="0 0 24 24">
        <path
          d="M20 6 9 17l-5-5"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2.4"
        />
      </svg>
    </span>
  );
}

function ProfileLoadingState() {
  return (
    <div className="grid gap-4">
      <LoadingSkeleton className="h-48 w-full" />
      <LoadingSkeleton className="h-10 w-full" />
      <LoadingSkeleton className="h-28 w-full" />
    </div>
  );
}

function readDisplayName(profile: OwnCoachProfile) {
  return (
    profile.publicName?.trim() ||
    profile.displayName?.trim() ||
    "مربی QuestLine"
  );
}

function readTrustSnapshot(
  result: PromiseSettledResult<CoachVerificationStatusResponse>
): TrustSnapshot {
  if (result.status === "rejected") {
    return {
      disciplines: [],
      status: null
    };
  }

  return {
    disciplines: result.value.selectedDisciplines
      .map((item) => item.sportDiscipline.nameFa)
      .filter(Boolean),
    status: result.value.verification.status
  };
}

function toPersianNumber(value: number) {
  return new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 0 }).format(value);
}
