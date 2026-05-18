"use client";

import { RequireRole } from "../../../components/auth";
import { AuthShell } from "../../../components/shells";
import { Badge, Card, PageHeader } from "../../../components/ui";

const placeholderCards = [
  "دعوت‌ها",
  "جلسات",
  "پرداخت‌ها",
  "پیام‌ها"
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
        {placeholderCards.map((title) => (
          <Card key={title}>
            <p className="text-ql-card-title text-foreground">{title}</p>
            <p className="mt-2 text-ql-body text-secondary">
              در مرحله بعد فعال می‌شود.
            </p>
          </Card>
        ))}
      </div>
    </div>
  );
}
