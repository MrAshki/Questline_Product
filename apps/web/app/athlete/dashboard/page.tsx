"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { RequireRole } from "../../../components/auth";
import { ProfileAvatar } from "../../../components/profile/ProfileAvatar";
import { AthleteAppShell } from "../../../components/shells";
import { Card } from "../../../components/ui";
import type { SafeUser } from "../../../lib/auth-client";

type VisualIconName =
  | "calendar"
  | "card"
  | "chart"
  | "message"
  | "spark"
  | "trend"
  | "user";

const athleteDashboardVisualFallback = {
  statusCards: [
    { icon: "chart", label: "پیشرفت ماهانه", tone: "accent", value: "۷۲٪" },
    { icon: "trend", label: "حضور ثبت شده", tone: "warning", value: "۶" },
    { icon: "card", label: "پرداخت‌شده", tone: "neutral", value: "تا ۱۴ تیر" },
    { icon: "calendar", label: "جلسه باقی‌مانده", tone: "success", value: "۸" }
  ],
  updates: [
    {
      description: "برنامه تمرینی این هفته برایت آماده است.",
      href: "/athlete/sessions",
      icon: "message",
      label: "مشاهده",
      title: "برنامه تمرین"
    },
    {
      description: "کوئست‌های عمومی و دعوت‌های خصوصی خودت را ببین.",
      href: "/athlete/quests",
      icon: "spark",
      label: "کوئست‌ها",
      title: "کوئست‌ها"
    },
    {
      description: "اگر دعوت تازه‌ای داری، از اینجا بررسی کن.",
      href: "/athlete/invites",
      icon: "spark",
      label: "دعوت‌ها",
      title: "ارتباط با مربی"
    },
    {
      description: "پیام‌رسانی در مرحله بعد فعال می‌شود.",
      icon: "message",
      label: "به‌زودی",
      title: "پیام‌ها"
    }
  ]
} satisfies {
  statusCards: Array<{
    icon: VisualIconName;
    label: string;
    tone: "accent" | "neutral" | "success" | "warning";
    value: string;
  }>;
  updates: Array<{
    description: string;
    href?: string;
    icon: VisualIconName;
    label: string;
    title: string;
  }>;
};

export default function AthleteDashboardPage() {
  return (
    <AthleteAppShell title="خانه">
      <RequireRole allowedRoles={["ATHLETE"]}>
        {({ user }) => <AthleteDashboardContent user={user} />}
      </RequireRole>
    </AthleteAppShell>
  );
}

function AthleteDashboardContent({ user }: { user: SafeUser }) {
  const displayName = user.displayName || "ورزشکار";

  return (
    <div className="flex flex-1 flex-col gap-3.5">
      <ProfileGreeting
        avatarUrl={user.avatarUrl}
        subtitle="مسیرت را ادامه بده، پیشرفت واقعی است"
        title={displayName}
      />

      <PriorityCard
        actionHref="/athlete/invites"
        actionLabel="بررسی دعوت‌ها"
        description="دعوت مربی را بررسی کن یا برنامه جلسات ثبت‌شده را از بخش جلسات ببین."
        meta="جلسه بعدی"
        title="برنامه تمرین"
      />

      <section className="grid gap-2.5">
        <h2 className="px-1 text-ql-card-title text-foreground">وضعیت من</h2>
        <div className="grid grid-cols-4 gap-2.5">
          {athleteDashboardVisualFallback.statusCards.map((card) => (
            <MetricCard {...card} key={card.label} />
          ))}
        </div>
      </section>

      <section className="grid gap-2.5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="px-1 text-ql-card-title text-foreground">
            پیام‌های جدید
          </h2>
          <Link className="text-ql-meta font-semibold text-action" href="/athlete/invites">
            مشاهده همه
          </Link>
        </div>

        <div className="grid gap-2.5">
          {athleteDashboardVisualFallback.updates.map((card) =>
            card.href ? (
              <Link href={card.href} key={card.title}>
                <DashboardCardContent
                  description={card.description}
                  icon={card.icon}
                  label={card.label}
                  title={card.title}
                />
              </Link>
            ) : (
              <div className="opacity-80" key={card.title}>
                <DashboardCardContent
                  description={card.description}
                  icon={card.icon}
                  label={card.label}
                  title={card.title}
                />
              </div>
            )
          )}
        </div>
      </section>
    </div>
  );
}

function ProfileGreeting({
  avatarUrl,
  subtitle,
  title
}: {
  avatarUrl?: string | null;
  subtitle: string;
  title: string;
}) {
  return (
    <header className="grid gap-4 pb-1 pt-1.5" dir="rtl">
      <div className="flex items-center justify-start">
        <Link
          aria-label="پروفایل ورزشکار"
          className="block rounded-full outline-none focus-visible:ring-2 focus-visible:ring-action focus-visible:ring-offset-2"
          href="/athlete/profile"
        >
          <ProfileAvatar
            avatarUrl={avatarUrl}
            imageAlt="تصویر پروفایل ورزشکار"
            name={title}
          />
        </Link>
      </div>
      <div className="text-right">
        <h2 className="font-heading text-xl font-bold text-foreground">
          سلام {title}
        </h2>
        <p className="mt-1 text-ql-body text-secondary">{subtitle}</p>
      </div>
    </header>
  );
}

function PriorityCard({
  actionHref,
  actionLabel,
  description,
  meta,
  title
}: {
  actionHref: string;
  actionLabel: string;
  description: string;
  meta: string;
  title: string;
}) {
  return (
    <Card className="relative isolate min-h-[10.75rem] overflow-hidden border-priority/20 bg-priority p-5 text-white shadow-surface">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_18%_18%,rgba(16,169,154,0.28),transparent_30%),linear-gradient(145deg,#071426_0%,#0d2036_58%,#071426_100%)]" />
      <div className="absolute -bottom-14 -left-8 -z-10 size-40 rounded-full bg-white/8 blur-2xl" />
      <div className="flex min-h-[8.2rem] flex-col justify-between gap-4">
        <div>
          <p className="text-ql-meta text-white/70">{meta}</p>
          <h2 className="mt-2 font-heading text-xl font-bold">{title}</h2>
          <p className="mt-2 max-w-[18rem] text-ql-body leading-7 text-white/74">
            {description}
          </p>
        </div>
        <Link
          className="inline-flex min-h-10 w-fit items-center justify-center rounded-control bg-action px-4 text-ql-meta font-semibold text-white shadow-soft"
          href={actionHref}
        >
          {actionLabel}
        </Link>
      </div>
    </Card>
  );
}

function MetricCard({
  icon,
  label,
  tone,
  value
}: {
  icon: VisualIconName;
  label: ReactNode;
  tone: "accent" | "neutral" | "success" | "warning";
  value: ReactNode;
}) {
  const toneClass: Record<typeof tone, string> = {
    accent: "bg-accent/10 text-accent ring-accent/15",
    neutral: "bg-violet-100 text-violet-700 ring-violet-200",
    success: "bg-success/10 text-success ring-success/15",
    warning: "bg-warning/10 text-warning ring-warning/15"
  };

  return (
    <Card className="min-h-[7.1rem] p-2.5 text-center">
      <span className={`mx-auto mb-2 grid size-9 place-items-center rounded-full ring-1 ${toneClass[tone]}`}>
        <VisualIcon className="size-4" name={icon} />
      </span>
      <p className="line-clamp-1 font-heading text-base font-bold text-foreground" dir="auto">
        {value}
      </p>
      <p className="mt-1 text-ql-meta text-secondary">{label}</p>
    </Card>
  );
}

function DashboardCardContent({
  description,
  icon,
  label,
  title
}: {
  description: string;
  icon: VisualIconName;
  label: string;
  title: string;
}) {
  return (
    <Card className="p-3.5 transition-colors hover:border-action">
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-control bg-surface-soft text-accent">
          <VisualIcon name={icon} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-ql-card-title text-foreground">{title}</p>
          <p className="mt-1 text-ql-body text-secondary">{description}</p>
        </div>
        <span className="shrink-0 text-ql-meta font-semibold text-action">
          {label}
        </span>
      </div>
    </Card>
  );
}

function VisualIcon({
  className = "size-5",
  name
}: {
  className?: string;
  name: VisualIconName;
}) {
  const paths: Record<VisualIconName, string> = {
    calendar:
      "M8 2v4M16 2v4M4 9h16M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z",
    card: "M3.5 7.5h17M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 15h4",
    chart: "M4 19V5M8 17v-5M13 17V8M18 17v-9M3 19h18",
    message:
      "M21 11.5a8.4 8.4 0 0 1-8.6 8.3 9.2 9.2 0 0 1-3.2-.6L4 21l1.8-4.7A8 8 0 0 1 4 11.5a8.5 8.5 0 0 1 17 0Z",
    spark: "M12 2l1.8 5.2L19 9l-5.2 1.8L12 16l-1.8-5.2L5 9l5.2-1.8L12 2Z",
    trend: "M4 16l5-5 4 4 7-8M15 7h5v5",
    user: "M16 20a4 4 0 0 0-8 0M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"
  };

  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        d={paths[name]}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.9"
      />
    </svg>
  );
}
