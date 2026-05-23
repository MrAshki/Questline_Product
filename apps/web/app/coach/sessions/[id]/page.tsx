import Link from "next/link";
import { CoachAppShell } from "../../../../components/shells";
import { Card } from "../../../../components/ui";

export default function CoachSessionDetailPage() {
  return (
    <CoachAppShell maxWidth="mobile" title="جزئیات جلسه">
      <Card className="mt-4 p-5 text-right" dir="rtl">
        <p className="font-heading text-ql-title text-foreground">
          جزئیات جلسه به کوئست منتقل شده
        </p>
        <p className="mt-3 text-ql-body leading-7 text-secondary">
          جلسه‌های جدید از مسیر کوئست‌ها مدیریت می‌شوند. اگر این جلسه قدیمی است، بعد از تکمیل مهاجرت داده‌ها به کوئست متصل می‌شود.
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
