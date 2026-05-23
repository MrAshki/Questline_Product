import Link from "next/link";
import { CoachAppShell } from "../../../components/shells";
import { Card } from "../../../components/ui";

export default function CoachAttendancePage() {
  return (
    <CoachAppShell maxWidth="mobile" title="حضور و غیاب">
      <Card className="mt-4 p-5 text-right" dir="rtl">
        <p className="font-heading text-ql-title text-foreground">
          حضور و غیاب داخل جلسه کوئست انجام می‌شود
        </p>
        <p className="mt-3 text-ql-body leading-7 text-secondary">
          برای ثبت حضور، وارد کوئست و سپس جزئیات همان جلسه شو.
        </p>
        <Link
          className="mt-5 inline-flex min-h-control w-full items-center justify-center rounded-control bg-action px-card text-ql-body font-semibold text-white shadow-soft"
          href="/coach/quests"
        >
          رفتن به کوئست‌ها
        </Link>
      </Card>
    </CoachAppShell>
  );
}
