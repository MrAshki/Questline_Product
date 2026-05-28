"use client";

import Link from "next/link";
import { RequireRole } from "../../../components/auth";
import { AthleteAppShell } from "../../../components/shells";
import { Badge, Card, PageHeader } from "../../../components/ui";

type SettingItem = {
  description: string;
  href?: string;
  label: string;
  status?: string;
};

type SettingSection = {
  items: SettingItem[];
  title: string;
};

const settingSections: SettingSection[] = [
  {
    title: "حساب و پروفایل",
    items: [
      {
        description: "نمای مالک پروفایل، خلاصه ورزشی و کنترل‌های امن",
        href: "/athlete/profile",
        label: "مرکز پروفایل ورزشکار"
      },
      {
        description: "ویرایش مستقیم اطلاعات پروفایل در مسیر اختصاصی بعدی کامل می‌شود.",
        label: "ویرایش اطلاعات پروفایل",
        status: "به‌زودی"
      },
      {
        description: "نمایش عمومی یا خصوصی پروفایل در نسخه‌های بعدی کامل می‌شود.",
        label: "وضعیت نمایش پروفایل",
        status: "نمایشی"
      }
    ]
  },
  {
    title: "اعلان‌ها",
    items: [
      {
        description: "یادآوری زمان جلسه‌ها بعدا از اینجا مدیریت می‌شود.",
        label: "اعلان جلسات",
        status: "به‌زودی"
      },
      {
        description: "دعوت‌های مربی فعلا از صفحه دعوت‌ها قابل بررسی است.",
        label: "اعلان دعوت‌ها",
        status: "به‌زودی"
      },
      {
        description: "اعلان پرداخت و تمدید تا تکمیل فاز پرداخت نمایشی می‌ماند.",
        label: "اعلان پرداخت و تمدید",
        status: "نمایشی"
      }
    ]
  },
  {
    title: "حریم خصوصی و امنیت",
    items: [
      {
        description: "انتخاب دقیق سطح نمایش پروفایل بعدا تکمیل می‌شود.",
        label: "وضعیت عمومی/خصوصی پروفایل",
        status: "نمایشی"
      },
      {
        description: "مسدودسازی و گزارش‌ها در MVP هنوز عملیات واقعی ندارد.",
        label: "مسدودسازی و گزارش‌ها",
        status: "غیرفعال"
      },
      {
        description: "مدیریت نشست‌ها و امنیت حساب در نسخه بعدی اضافه می‌شود.",
        label: "نشست‌ها و امنیت حساب",
        status: "به‌زودی"
      }
    ]
  },
  {
    title: "پشتیبانی",
    items: [
      {
        description: "مسیر راهنما و پشتیبانی هنوز به صفحه مستقل وصل نشده است.",
        label: "راهنما و پشتیبانی",
        status: "به‌زودی"
      }
    ]
  }
];

export default function AthleteSettingsPage() {
  return (
    <AthleteAppShell title="تنظیمات ورزشکار">
      <RequireRole allowedRoles={["ATHLETE"]}>
        <AthleteSettingsContent />
      </RequireRole>
    </AthleteAppShell>
  );
}

function AthleteSettingsContent() {
  return (
    <div className="flex flex-1 flex-col gap-4 pb-4" dir="rtl">
      <PageHeader
        description="حساب، پروفایل، اعلان‌ها و حریم خصوصی خود را مدیریت کن."
        title="تنظیمات ورزشکار"
      />

      <div className="grid gap-4">
        {settingSections.map((section, index) => (
          <SettingsSection
            id={`athlete-settings-${index}`}
            key={section.title}
            section={section}
          />
        ))}
      </div>
    </div>
  );
}

function SettingsSection({
  id,
  section
}: {
  id: string;
  section: SettingSection;
}) {
  return (
    <section className="grid gap-2" aria-labelledby={id}>
      <h2 className="px-1 text-ql-card-title text-foreground" id={id}>
        {section.title}
      </h2>
      <div className="grid gap-2">
        {section.items.map((item) => (
          <SettingCard item={item} key={item.label} />
        ))}
      </div>
    </section>
  );
}

function SettingCard({ item }: { item: SettingItem }) {
  const content = (
    <Card
      className={[
        "p-3 transition-colors",
        item.href ? "hover:border-action" : "opacity-85"
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-ql-body font-semibold text-foreground">
            {item.label}
          </p>
          <p className="mt-1 text-ql-meta text-secondary">
            {item.description}
          </p>
        </div>
        {item.status ? (
          <Badge className="shrink-0" tone="neutral">
            {item.status}
          </Badge>
        ) : (
          <span className="shrink-0 text-ql-meta font-semibold text-action">
            ورود
          </span>
        )}
      </div>
    </Card>
  );

  if (item.href) {
    return <Link href={item.href}>{content}</Link>;
  }

  return (
    <div aria-disabled="true" role="link">
      {content}
    </div>
  );
}
