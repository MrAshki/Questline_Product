"use client";

import Link from "next/link";
import { RequireRole } from "../../../../components/auth";
import { CoachAppShell } from "../../../../components/shells";
import { Button, Card, PageHeader } from "../../../../components/ui";

export default function CoachSessionCancellationSupportPage() {
  return (
    <CoachAppShell maxWidth="mobile" title="پشتیبانی">
      <RequireRole allowedRoles={["COACH"]}>
        <div className="flex flex-col gap-4">
          <PageHeader
            kicker="پشتیبانی مربی"
            title="درخواست پشتیبانی لغو کلاس"
            description="این صفحه در مرحله بعد برای ثبت درخواست لغو کلاس و بررسی پشتیبانی کامل می‌شود."
            action={
              <Link className="text-ql-body font-medium text-secondary" href="/coach/dashboard">
                بازگشت
              </Link>
            }
          />

          <Card>
            <p className="text-ql-body text-secondary">
              این صفحه در مرحله بعد برای ثبت درخواست لغو کلاس و بررسی پشتیبانی کامل می‌شود.
            </p>
            <div className="mt-4">
              <Link href="/coach/dashboard">
                <Button className="w-full" variant="secondary">
                  بازگشت به داشبورد
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </RequireRole>
    </CoachAppShell>
  );
}
