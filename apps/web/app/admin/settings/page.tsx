"use client";

import Link from "next/link";
import { RequireRole } from "../../../components/auth";
import { AdminShell } from "../../../components/shells";

export default function AdminSettingsPage() {
  return (
    <AdminShell>
      <RequireRole allowedRoles={["SUPER_ADMIN", "MODERATOR"]}>
        <section className="grid gap-3 text-right" dir="rtl">
          <Link
            className="inline-flex min-h-9 w-fit items-center rounded-control border border-border bg-surface px-3 text-ql-meta font-semibold text-secondary"
            href="/admin/coach-verifications"
          >
            بازگشت
          </Link>

          <div className="grid gap-2 rounded-[1.25rem] border border-border bg-surface p-4">
            <h1 className="font-heading text-lg font-bold text-foreground">
              تنظیمات مدیر
            </h1>
            <p className="text-ql-body leading-6 text-secondary">
              تنظیمات مدیریت هنوز ساخته نشده است.
            </p>
          </div>
        </section>
      </RequireRole>
    </AdminShell>
  );
}
