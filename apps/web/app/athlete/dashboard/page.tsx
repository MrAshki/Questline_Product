"use client";

import Link from "next/link";
import { RequireRole } from "../../../components/auth";
import { AthleteAppShell } from "../../../components/shells";
import { Badge, Card, PageHeader } from "../../../components/ui";

const dashboardCards = [
  {
    title: "دعوت‌ها",
    description: "دعوت‌های مربی را ببین و برای قبول یا رد تصمیم بگیر.",
    href: "/athlete/invites"
  },
  {
    title: "جلسات",
    description: "جلسه‌هایی که مربی برایت ثبت کرده از اینجا دیده می‌شود.",
    href: "/athlete/sessions"
  },
  {
    title: "پرداخت‌ها",
    description: "در مرحله بعد فعال می‌شود."
  },
  {
    title: "پیام‌ها",
    description: "در مرحله بعد فعال می‌شود."
  }
];

export default function AthleteDashboardPage() {
  return (
    <AthleteAppShell title="خانه ورزشکار">
      <RequireRole allowedRoles={["ATHLETE"]}>
        <AthleteDashboardContent />
      </RequireRole>
    </AthleteAppShell>
  );
}

function AthleteDashboardContent() {
  return (
    <div className="flex flex-1 flex-col gap-section">
      <PageHeader
        kicker="خانه ورزشکار"
        title="خانه ورزشکار"
        description="جلسات، دعوت‌ها، پرداخت‌ها و پیام‌ها از اینجا مدیریت می‌شود."
        action={<Badge tone="warning">نمای اولیه</Badge>}
      />

      <div className="grid gap-3 sm:grid-cols-2">
        {dashboardCards.map((card) =>
          card.href ? (
            <Link href={card.href} key={card.title}>
              <Card className="transition-colors hover:border-action">
                <DashboardCardContent
                  description={card.description}
                  title={card.title}
                />
                <p className="mt-3 text-ql-body font-medium text-action">
                  ورود
                </p>
              </Card>
            </Link>
          ) : (
            <Card className="opacity-80" key={card.title}>
              <DashboardCardContent
                description={card.description}
                title={card.title}
              />
            </Card>
          )
        )}
      </div>
    </div>
  );
}

function DashboardCardContent({
  description,
  title
}: {
  description: string;
  title: string;
}) {
  return (
    <>
      <p className="text-ql-card-title text-foreground">{title}</p>
      <p className="mt-2 text-ql-body text-secondary">{description}</p>
    </>
  );
}

