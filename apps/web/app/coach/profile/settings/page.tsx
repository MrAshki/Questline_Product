"use client";

import Link from "next/link";
import { RequireRole } from "../../../../components/auth";
import { CoachAppShell } from "../../../../components/shells";
import { Badge, Card } from "../../../../components/ui";

type SettingRow = {
  description?: string;
  href?: string;
  icon: IconName;
  label: string;
  status?: string;
};

type IconName =
  | "arrow-right"
  | "bell"
  | "card"
  | "lock"
  | "message"
  | "report"
  | "search"
  | "shield"
  | "user";

const disabledSettingRows: SettingRow[] = [
  { icon: "bell", label: "اعلان‌ها", status: "به‌زودی" },
  { icon: "shield", label: "حریم خصوصی پیشرفته", status: "بعداً" },
  { icon: "report", label: "مسدودی و گزارش‌ها", status: "بعداً" },
  { icon: "lock", label: "امنیت حساب", status: "بعداً" },
  { icon: "message", label: "پیام‌رسانی", status: "به‌زودی" },
  { icon: "card", label: "پرداخت‌ها", status: "به‌زودی" },
  { icon: "user", label: "حساب کاربری", status: "بعداً" }
];

export default function CoachProfileSettingsPage() {
  return (
    <CoachAppShell>
      <RequireRole allowedRoles={["COACH"]}>
        <CoachProfileSettingsContent />
      </RequireRole>
    </CoachAppShell>
  );
}

function CoachProfileSettingsContent() {
  return (
    <div className="flex flex-1 flex-col gap-3" dir="rtl">
      <SettingsSearchRow />

      <Card className="divide-y divide-border/70 overflow-hidden rounded-[1.25rem] p-0 shadow-none">
        <SettingLinkRow
          description="نام، شهر، معرفی و تصویر"
          href="/coach/profile/settings/edit"
          icon="user"
          label="ویرایش پروفایل"
        />
        <SettingLinkRow
          description="وضعیت تایید مربی"
          href="/coach/verification"
          icon="shield"
          label="احراز هویت و اعتماد"
        />
        {disabledSettingRows.map((row) => (
          <DisabledSettingRow key={row.label} row={row} />
        ))}
      </Card>
    </div>
  );
}

function SettingsSearchRow() {
  return (
    <div className="flex items-center gap-2">
      <Link
        aria-label="بازگشت به پروفایل"
        className="grid size-11 shrink-0 place-items-center rounded-[1.15rem] border border-border bg-surface text-secondary transition-colors hover:text-foreground"
        href="/coach/profile"
        title="بازگشت به پروفایل"
      >
        <SmallIcon name="arrow-right" />
        <span className="sr-only">بازگشت به پروفایل</span>
      </Link>
      <DisabledSearchRow />
    </div>
  );
}

function DisabledSearchRow() {
  return (
    <div
      aria-disabled="true"
      className="grid min-h-11 flex-1 cursor-not-allowed grid-cols-[auto_1fr_auto] items-center gap-3 rounded-[1.15rem] border border-border bg-surface-soft px-3 text-muted opacity-75"
    >
      <SmallIcon name="search" />
      <span className="text-right text-ql-body">جست‌وجو در تنظیمات</span>
      <Badge tone="neutral">بعداً</Badge>
    </div>
  );
}

function SettingLinkRow({
  description,
  href,
  icon,
  label
}: Required<Pick<SettingRow, "href" | "icon" | "label">> &
  Pick<SettingRow, "description">) {
  return (
    <Link
      className="grid min-h-14 grid-cols-[auto_1fr_auto] items-center gap-3 px-4 py-2.5 transition-colors hover:bg-surface-soft"
      href={href}
    >
      <SmallIcon name={icon} />
      <span className="min-w-0 text-right">
        <span className="block text-ql-body font-semibold text-foreground">
          {label}
        </span>
        {description ? (
          <span className="mt-0.5 block truncate text-ql-meta text-secondary">
            {description}
          </span>
        ) : null}
      </span>
      <span className="text-lg leading-none text-muted" aria-hidden="true">
        ‹
      </span>
    </Link>
  );
}

function DisabledSettingRow({ row }: { row: SettingRow }) {
  return (
    <div
      aria-disabled="true"
      className="grid min-h-14 cursor-not-allowed grid-cols-[auto_1fr_auto] items-center gap-3 px-4 py-2.5 opacity-60"
    >
      <SmallIcon name={row.icon} />
      <span className="min-w-0 text-right text-ql-body font-semibold text-secondary">
        {row.label}
      </span>
      <Badge tone="neutral">{row.status}</Badge>
    </div>
  );
}

function SmallIcon({ name }: { name: IconName }) {
  const path = iconPaths[name];

  return (
    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-soft text-secondary">
      <svg
        aria-hidden="true"
        className="size-4"
        fill="none"
        viewBox="0 0 24 24"
      >
        <path
          d={path}
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.9"
        />
      </svg>
    </span>
  );
}

const iconPaths: Record<IconName, string> = {
  "arrow-right": "M5 12h14M13 6l6 6-6 6",
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM13.7 21a2 2 0 0 1-3.4 0",
  card: "M3.5 7.5h17M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 15h4",
  lock: "M7 10V8a5 5 0 0 1 10 0v2M6 10h12a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 18 21H6a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 6 10Z",
  message: "M21 11.5a8.4 8.4 0 0 1-8.6 8.3 9.2 9.2 0 0 1-3.2-.6L4 21l1.8-4.7A8 8 0 0 1 4 11.5a8.5 8.5 0 0 1 17 0Z",
  report: "M12 9v4M12 17h.01M10.3 3.9 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z",
  search: "m21 21-4.5-4.5M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Z",
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10ZM9 12l2 2 4-5",
  user: "M16 20a4 4 0 0 0-8 0M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"
};
