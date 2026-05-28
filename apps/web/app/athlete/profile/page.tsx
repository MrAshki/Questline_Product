"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { RequireRole } from "../../../components/auth";
import { ProfileAvatar } from "../../../components/profile/ProfileAvatar";
import { AthleteAppShell } from "../../../components/shells";
import {
  Badge,
  Button,
  Card,
  ErrorState,
  LoadingSkeleton
} from "../../../components/ui";
import {
  getMyAthleteProfile,
  type OwnAthleteProfile,
  type ProfileVisibility,
  type SafeUser
} from "../../../lib/auth-client";

type ProfileTab = "overview" | "activity" | "privacy";

type ProfileStats = {
  coaches: number | null;
  followers: number | null;
  following: number | null;
  quests: number | null;
};

const athleteStats: ProfileStats = {
  coaches: null,
  followers: null,
  following: null,
  quests: null
};

const visibilityLabels: Record<ProfileVisibility, string> = {
  PRIVATE: "خصوصی",
  PUBLIC: "عمومی"
};

export default function AthleteProfilePage() {
  return (
    <AthleteAppShell title="پروفایل ورزشکار">
      <RequireRole allowedRoles={["ATHLETE"]}>
        {({ accessToken, user }) => (
          <AthleteProfileContent accessToken={accessToken} user={user} />
        )}
      </RequireRole>
    </AthleteAppShell>
  );
}

function AthleteProfileContent({
  accessToken,
  user
}: {
  accessToken: string;
  user: SafeUser;
}) {
  const [activeTab, setActiveTab] = useState<ProfileTab>("overview");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [profile, setProfile] = useState<OwnAthleteProfile | null>(null);

  async function loadProfile() {
    setIsLoading(true);
    setError("");

    try {
      setProfile(await getMyAthleteProfile(accessToken));
    } catch (loadError) {
      setProfile(null);
      setError(
        loadError instanceof Error
          ? loadError.message
          : "بارگذاری پروفایل انجام نشد."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    let isMounted = true;

    async function loadMountedProfile() {
      setIsLoading(true);
      setError("");

      try {
        const nextProfile = await getMyAthleteProfile(accessToken);

        if (isMounted) {
          setProfile(nextProfile);
        }
      } catch (loadError) {
        if (isMounted) {
          setProfile(null);
          setError(
            loadError instanceof Error
              ? loadError.message
              : "بارگذاری پروفایل انجام نشد."
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void loadMountedProfile();

    return () => {
      isMounted = false;
    };
  }, [accessToken]);

  return (
    <div className="flex flex-1 flex-col gap-3" dir="rtl">
      {isLoading ? <ProfileLoadingState /> : null}

      {!isLoading && (error || !profile) ? (
        <ErrorState
          action={<Button onClick={() => void loadProfile()}>تلاش دوباره</Button>}
          description={error || "پروفایل ورزشکار در دسترس نیست."}
          title="خطا در بارگذاری"
        />
      ) : null}

      {!isLoading && !error && profile ? (
        <ProfileHub
          activeTab={activeTab}
          profile={profile}
          stats={athleteStats}
          user={user}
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
  user
}: {
  activeTab: ProfileTab;
  onTabChange: (tab: ProfileTab) => void;
  profile: OwnAthleteProfile;
  stats: ProfileStats;
  user: SafeUser;
}) {
  const displayName = readDisplayName(profile, user);
  const city = profile.city?.trim() || "شهر ثبت نشده";
  const sportSummary = "رشته ثبت نشده";
  const bio =
    "معرفی کوتاه، هدف تمرینی و تمرکز ورزشی ورزشکار بعدا تکمیل می‌شود.";

  return (
    <>
      <section className="grid gap-3 border-b border-border/70 pb-3">
        <div className="flex items-center gap-4">
          <div className="relative shrink-0">
            <ProfileAvatar
              avatarUrl={profile.avatarUrl || user.avatarUrl}
              imageAlt="تصویر پروفایل ورزشکار"
              name={displayName}
              size="lg"
            />
          </div>

          <StatsRow stats={stats} />
        </div>

        <div className="grid gap-2 text-right">
          <div className="flex flex-wrap items-center justify-start gap-2">
            <h1 className="min-w-0 flex-1 truncate font-heading text-lg font-bold text-foreground">
              {displayName}
            </h1>
            <Badge className="shrink-0" tone="accent">
              ورزشکار
            </Badge>
            <Badge
              className="shrink-0"
              tone={profile.profileVisibility === "PUBLIC" ? "success" : "neutral"}
            >
              {visibilityLabels[profile.profileVisibility]}
            </Badge>
          </div>
          <p className="truncate text-ql-body text-secondary">
            {city} · {sportSummary}
          </p>
          <p className="line-clamp-2 text-ql-body leading-6 text-secondary">
            {bio}
          </p>
          <div className="flex justify-end">
            <InlineLink href="/athlete/settings">ویرایش / تنظیمات</InlineLink>
          </div>
        </div>
      </section>

      <ProfileTabs activeTab={activeTab} onTabChange={onTabChange} />
      <ProfileTabPanel
        activeTab={activeTab}
        city={city}
        profile={profile}
        sportSummary={sportSummary}
        stats={stats}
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
      <StatItem label="مربی فعال" value={stats.coaches} />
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
    { value: "overview", label: "نمای کلی" },
    { value: "activity", label: "فعالیت" },
    { value: "privacy", label: "حریم خصوصی" }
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
  sportSummary,
  stats
}: {
  activeTab: ProfileTab;
  city: string;
  profile: OwnAthleteProfile;
  sportSummary: string;
  stats: ProfileStats;
}) {
  if (activeTab === "activity") {
    return (
      <Card className="grid gap-3 rounded-[1.25rem] border-border/80 p-3">
        <SectionHeader
          action={<InlineLink href="/athlete/quests">کوئست‌ها</InlineLink>}
          title="کوئست‌ها / فعالیت"
        />
        <InfoRow
          label="کوئست‌ها"
          value={
            stats.quests === null
              ? "آمار کوئست‌ها فعلا نمایشی است."
              : `${toPersianNumber(stats.quests)} مورد ثبت شده`
          }
        />
        <InfoRow
          label="جلسات"
          value="جلسات اخیر و تقویم تمرین از مسیرهای جداگانه قابل مشاهده است."
        />
        <InfoRow
          label="حضور"
          value="خلاصه حضور پس از ثبت جلسه‌ها کامل می‌شود."
        />
      </Card>
    );
  }

  if (activeTab === "privacy") {
    return (
      <Card className="grid gap-3 rounded-[1.25rem] border-border/80 p-3">
        <SectionHeader
          action={<InlineLink href="/athlete/settings">تنظیمات</InlineLink>}
          title="تنظیمات / حریم خصوصی"
        />
        <InfoRow
          label="نمایش"
          value={visibilityLabels[profile.profileVisibility]}
        />
        <InfoRow
          label="ایمنی"
          value="اطلاعات حساس و داده‌های خصوصی در پروفایل عمومی نمایش داده نمی‌شود."
        />
        <InfoRow
          label="ویرایش"
          value="ویرایش اطلاعات پروفایل از تنظیمات ورزشکار مدیریت می‌شود."
        />
      </Card>
    );
  }

  return (
    <Card className="grid gap-3 rounded-[1.25rem] border-border/80 p-3">
      <SectionHeader title="نمای کلی پروفایل" />
      <InfoRow label="رشته‌ها" value={sportSummary} />
      <InfoRow label="شهر" value={city} />
      <InfoRow
        label="هدف تمرین"
        value="هدف تمرینی و تمرکز ورزشی فعلا به شکل خلاصه و نمایشی نگهداری می‌شود."
      />
      <InfoRow
        label="پیشرفت"
        value="نشان و سطح فعلا جایگاه نمایشی دارد و منطق واقعی امتیازدهی فعال نیست."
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

function ProfileLoadingState() {
  return (
    <div className="grid gap-4">
      <LoadingSkeleton className="h-48 w-full" />
      <LoadingSkeleton className="h-10 w-full" />
      <LoadingSkeleton className="h-28 w-full" />
    </div>
  );
}

function readDisplayName(profile: OwnAthleteProfile, user: SafeUser) {
  return (
    profile.publicName?.trim() ||
    profile.displayName?.trim() ||
    user.displayName?.trim() ||
    "ورزشکار QuestLine"
  );
}

function toPersianNumber(value: number) {
  return new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 0 }).format(value);
}
