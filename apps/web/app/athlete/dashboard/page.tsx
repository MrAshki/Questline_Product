"use client";

import Link from "next/link";
import { RequireRole } from "../../../components/auth";
import { AuthShell } from "../../../components/shells";
import { Badge, Card, PageHeader } from "../../../components/ui";

const placeholderCards = [
  {
    title: "دعوت‌ها",
    description: "دعوت‌های مربی را ببین و برای قبول یا رد تصمیم بگیر.",
    href: "/athlete/invites"
  },
  {
    title: "جلسات",
    description: "در مرحله بعد فعال می‌شود."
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
    <AuthShell className="max-w-3xl">
      <RequireRole allowedRoles={["ATHLETE"]}>
        <AthleteDashboardContent />
      </RequireRole>
    </AuthShell>
  );
}

function AthleteDashboardContent() {
  return (
    <div className="flex flex-1 flex-col gap-section py-4" dir="rtl">
      <PageHeader
        kicker="خانه ورزشکار"
        title="خانه ورزشکار"
        description="جلسات، دعوت‌ها، پرداخت‌ها و پیام‌ها از اینجا مدیریت می‌شود."
        action={<Badge tone="warning">نمای اولیه</Badge>}
      />

      <div className="grid gap-3 sm:grid-cols-2">
        {placeholderCards.map((card) =>
          card.href ? (
            <Link href={card.href} key={card.title}>
              <Card className="transition-colors hover:border-action">
                <p className="text-ql-card-title text-foreground">
                  {card.title}
                </p>
                <p className="mt-2 text-ql-body text-secondary">
                  {card.description}
                </p>
                <p className="mt-3 text-ql-body font-medium text-action">
                  ورود
                </p>
              </Card>
            </Link>
          ) : (
            <Card key={card.title}>
              <p className="text-ql-card-title text-foreground">
                {card.title}
              </p>
              <p className="mt-2 text-ql-body text-secondary">
                {card.description}
              </p>
            </Card>
          )
        )}
      </div>
    </div>
  );
}
