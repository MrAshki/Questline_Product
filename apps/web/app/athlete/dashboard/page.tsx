"use client";

import Link from "next/link";
import { RequireRole } from "../../../components/auth";
import { ProfileAvatar } from "../../../components/profile/ProfileAvatar";
import { AthleteAppShell } from "../../../components/shells";
import { Badge, Card } from "../../../components/ui";
import type { SafeUser } from "../../../lib/auth-client";

type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger";

type VisualIconName =
  | "calendar"
  | "card"
  | "check"
  | "clock"
  | "message"
  | "profile"
  | "spark"
  | "users";

type QuickAction = {
  description: string;
  disabledLabel?: string;
  href?: string;
  icon: VisualIconName;
  label: string;
};

type MiniSummary = {
  badge: string;
  description: string;
  icon: VisualIconName;
  label: string;
  tone: BadgeTone;
};

const quickActions: QuickAction[] = [
  {
    description: "برنامه هفته",
    href: "/athlete/calendar",
    icon: "calendar",
    label: "تقویم"
  },
  {
    description: "کوئست‌ها / جلسات",
    href: "/athlete/quests",
    icon: "spark",
    label: "کوئست‌ها"
  },
  {
    description: "دعوت مربی",
    href: "/athlete/invites",
    icon: "users",
    label: "دعوت‌ها"
  },
  {
    description: "فاز ۱۴",
    disabledLabel: "نمایشی",
    icon: "card",
    label: "پرداخت‌ها"
  },
  {
    description: "بعدا فعال می‌شود",
    disabledLabel: "غیرفعال",
    icon: "message",
    label: "پیام‌ها"
  },
  {
    description: "پروفایل من",
    href: "/athlete/profile",
    icon: "profile",
    label: "پروفایل"
  }
];

const miniSummaries: MiniSummary[] = [
  {
    badge: "نمایشی",
    description: "پرداخت و تمدید تا تکمیل فاز ۱۴ فقط خلاصه امن دارد.",
    icon: "card",
    label: "پرداخت و تمدید",
    tone: "warning"
  },
  {
    badge: "به‌زودی",
    description: "گفتگو فقط پس از تکمیل پیام‌رسانی و رضایت دوطرفه فعال می‌شود.",
    icon: "message",
    label: "پیام‌ها",
    tone: "neutral"
  },
  {
    badge: "۰ / ۰ / ۰",
    description: "حضور، غیبت موجه و برنامه فعلی پس از ثبت جلسات نمایش داده می‌شود.",
    icon: "check",
    label: "حضور",
    tone: "success"
  }
];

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
  const displayName = user.displayName?.trim() || "ورزشکار";

  return (
    <div className="flex flex-1 flex-col gap-3 pb-4" dir="rtl">
      <AthleteHomeHeader
        avatarUrl={user.avatarUrl}
        displayName={displayName}
      />

      <PrimaryStatusCard />
      <NextSessionCard />
      <QuickActionsGrid />
      <MiniSummaries />
    </div>
  );
}

function AthleteHomeHeader({
  avatarUrl,
  displayName
}: {
  avatarUrl: string | null;
  displayName: string;
}) {
  return (
    <header className="flex items-start justify-between gap-3 pb-1 pt-2">
      <div className="min-w-0">
        <h1 className="font-heading text-ql-title text-foreground">
          سلام، {displayName}
        </h1>
        <p className="mt-1 text-ql-body text-secondary">
          وضعیت امروز تمرین و کوئست‌های شما
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <IconLink href="/athlete/calendar" icon="calendar" label="تقویم" />
        <IconLink href="/athlete/settings" icon="profile" label="تنظیمات" />
        <Link
          aria-label="پروفایل ورزشکار"
          className="rounded-full outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-action focus-visible:ring-offset-2"
          href="/athlete/profile"
        >
          <ProfileAvatar
            avatarUrl={avatarUrl}
            imageAlt="تصویر پروفایل ورزشکار"
            name={displayName}
          />
        </Link>
      </div>
    </header>
  );
}

function PrimaryStatusCard() {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-ql-meta font-semibold text-accent">وضعیت رابطه</p>
          <h2 className="mt-1 text-ql-card-title text-foreground">
            مربی فعال هنوز کامل نشده
          </h2>
          <p className="mt-1 text-ql-body text-secondary">
            دعوت مربی را بررسی کن؛ پذیرش دعوت فقط شروع آماده‌سازی است.
          </p>
        </div>
        <Badge className="shrink-0" tone="warning">
          در انتظار تکمیل
        </Badge>
      </div>
      <div className="mt-3 flex justify-end">
        <ActionLink href="/athlete/invites" label="بررسی دعوت‌ها" />
      </div>
    </Card>
  );
}

function NextSessionCard() {
  return (
    <Card className="p-4">
      <div className="flex items-start gap-3">
        <IconSurface icon="calendar" tone="accent" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-ql-meta font-semibold text-accent">
              جلسه بعدی
            </p>
            <Badge tone="neutral">در انتظار برنامه</Badge>
          </div>
          <p className="mt-1 text-ql-card-title text-foreground">
            زمان ثبت نشده
          </p>
          <p className="mt-1 text-ql-body text-secondary">
            بعد از ثبت جلسه، زمان، مربی و وضعیت حضور همین‌جا کوتاه نمایش داده
            می‌شود.
          </p>
          <div className="mt-3 flex justify-end">
            <ActionLink href="/athlete/calendar" label="مشاهده تقویم" />
          </div>
        </div>
      </div>
    </Card>
  );
}

function QuickActionsGrid() {
  return (
    <section className="grid gap-2">
      <div className="grid grid-cols-2 gap-2">
        {quickActions.map((action) => (
          <QuickActionCard action={action} key={action.label} />
        ))}
      </div>
    </section>
  );
}

function MiniSummaries() {
  return (
    <Card className="grid gap-1.5 p-3">
      {miniSummaries.map((item) => (
        <MiniSummaryRow item={item} key={item.label} />
      ))}
    </Card>
  );
}

function MiniSummaryRow({ item }: { item: MiniSummary }) {
  return (
    <div className="flex items-start gap-2.5 rounded-control px-1 py-2">
      <IconSurface icon={item.icon} tone={item.tone} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-ql-body font-semibold text-foreground">
            {item.label}
          </p>
          <Badge tone={item.tone}>{item.badge}</Badge>
        </div>
        <p className="mt-0.5 text-ql-meta text-secondary">
          {item.description}
        </p>
      </div>
    </div>
  );
}

function QuickActionCard({ action }: { action: QuickAction }) {
  const content = (
    <Card
      className={[
        "p-3 transition-colors",
        action.href ? "hover:border-action" : "opacity-80"
      ].join(" ")}
    >
      <div className="flex items-start gap-2.5">
        <IconSurface
          icon={action.icon}
          tone={action.href ? "accent" : "neutral"}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <p className="text-ql-body font-semibold text-foreground">
              {action.label}
            </p>
            {action.disabledLabel ? (
              <Badge tone="neutral">{action.disabledLabel}</Badge>
            ) : null}
          </div>
          <p className="mt-1 text-ql-meta text-secondary">
            {action.description}
          </p>
        </div>
      </div>
    </Card>
  );

  if (action.href) {
    return <Link href={action.href}>{content}</Link>;
  }

  return (
    <div aria-disabled="true" role="link">
      {content}
    </div>
  );
}

function IconLink({
  href,
  icon,
  label
}: {
  href: string;
  icon: VisualIconName;
  label: string;
}) {
  return (
    <Link
      aria-label={label}
      className="grid size-10 place-items-center rounded-full border border-border bg-surface text-secondary shadow-soft transition-colors hover:border-action hover:text-action focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action focus-visible:ring-offset-2"
      href={href}
      title={label}
    >
      <VisualIcon className="size-5" name={icon} />
    </Link>
  );
}

function ActionLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      className="inline-flex min-h-9 items-center justify-center rounded-control bg-action px-3 text-ql-meta font-semibold text-white shadow-soft transition-colors hover:bg-action/90"
      href={href}
    >
      {label}
    </Link>
  );
}

function IconSurface({
  icon,
  tone
}: {
  icon: VisualIconName;
  tone: BadgeTone;
}) {
  const toneClass: Record<BadgeTone, string> = {
    accent: "bg-accent/10 text-accent ring-accent/15",
    danger: "bg-danger/10 text-danger ring-danger/15",
    neutral: "bg-surface-soft text-secondary ring-border",
    success: "bg-success/10 text-success ring-success/15",
    warning: "bg-warning/10 text-warning ring-warning/15"
  };

  return (
    <span
      className={`grid size-9 shrink-0 place-items-center rounded-control ring-1 ${toneClass[tone]}`}
    >
      <VisualIcon className="size-4" name={icon} />
    </span>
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
    check: "M20 6 9 17l-5-5",
    clock: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
    message:
      "M21 11.5a8.4 8.4 0 0 1-8.6 8.3 9.2 9.2 0 0 1-3.2-.6L4 21l1.8-4.7A8 8 0 0 1 4 11.5a8.5 8.5 0 0 1 17 0Z",
    profile:
      "M16 20a4 4 0 0 0-8 0M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
    spark:
      "M12 2l1.8 5.2L19 9l-5.2 1.8L12 16l-1.8-5.2L5 9l5.2-1.8L12 2Z",
    users:
      "M16 20a4 4 0 0 0-8 0M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM20 19a3 3 0 0 0-4-2.8M17 5.2a3 3 0 0 1 0 5.6"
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
