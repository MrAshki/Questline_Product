"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { HTMLAttributes, ReactNode } from "react";
import { Badge } from "../ui";

type ShellProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
};

type AppShellProps = ShellProps & {
  title?: ReactNode;
  status?: ReactNode;
};

type NavItem = {
  href?: string;
  label: string;
  disabled?: boolean;
};

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

const coachNavItems: NavItem[] = [
  { href: "/coach/dashboard", label: "امروز" },
  { href: "/coach/athletes", label: "ورزشکاران" },
  { label: "جلسات", disabled: true },
  { label: "پیام‌ها", disabled: true },
  { href: "/coach/verification", label: "بیشتر" }
];

const athleteNavItems: NavItem[] = [
  { href: "/athlete", label: "خانه" },
  { href: "/athlete/sessions", label: "جلسات" },
  { href: "/athlete/payments", label: "پرداخت‌ها" },
  { href: "/athlete/messages", label: "پیام‌ها" },
  { href: "/athlete/more", label: "بیشتر" }
];

const adminNavItems: NavItem[] = [
  { href: "/admin", label: "مرور" },
  { href: "/admin/reviews", label: "بررسی‌ها" },
  { href: "/admin/users", label: "کاربران" }
];

export function PublicShell({ children, className, ...props }: ShellProps) {
  return (
    <main
      className={cn(
        "mx-auto flex min-h-dvh w-full max-w-md flex-col px-page py-section sm:max-w-2xl",
        className
      )}
      {...props}
    >
      {children}
    </main>
  );
}

export function AuthShell({ children, className, ...props }: ShellProps) {
  return (
    <main
      className="flex min-h-dvh w-full px-4 py-6 sm:px-6 md:grid md:place-items-center md:py-section"
      {...props}
    >
      <div
        className={cn(
          "mx-auto flex min-h-[calc(100dvh-3rem)] w-full max-w-[420px] flex-col md:min-h-0",
          className
        )}
      >
        {children}
      </div>
    </main>
  );
}

function MobileBottomNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2 shadow-surface backdrop-blur">
      <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
        {items.map((item) => {
          const isActive =
            Boolean(item.href) &&
            (pathname === item.href ||
              (item.href === "/coach/athletes" &&
                pathname.startsWith("/coach/athletes/")));

          if (item.disabled) {
            return (
              <button
                className="flex min-h-12 cursor-not-allowed flex-col items-center justify-center rounded-control px-1 text-center text-ql-meta font-semibold text-muted opacity-70"
                disabled
                key={item.label}
                type="button"
              >
                <span>{item.label}</span>
                <span className="mt-0.5 text-[10px] leading-none">به‌زودی</span>
              </button>
            );
          }

          return (
            <Link
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex min-h-12 flex-col items-center justify-center rounded-control px-1 text-center text-ql-meta font-semibold text-secondary transition-colors",
                isActive && "bg-surface-soft text-action"
              )}
              href={item.href ?? "#"}
              key={item.label}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

function RoleAppShell({
  children,
  className,
  items,
  status,
  title,
  ...props
}: AppShellProps & { items: NavItem[] }) {
  return (
    <div className="min-h-dvh bg-background" dir="rtl" {...props}>
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 px-4 py-3 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <p className="font-heading text-ql-card-title text-foreground">
            {title}
          </p>
          {status ? <div className="shrink-0">{status}</div> : null}
        </div>
      </header>
      <main
        className={cn(
          "mx-auto flex min-h-[calc(100dvh-57px)] max-w-3xl flex-col px-4 py-4 pb-28 sm:px-6",
          className
        )}
      >
        {children}
      </main>
      <MobileBottomNav items={items} />
    </div>
  );
}

export function CoachAppShell({
  title = "مربی",
  status,
  ...props
}: AppShellProps) {
  return (
    <RoleAppShell
      items={coachNavItems}
      status={status}
      title={title}
      {...props}
    />
  );
}

export function AthleteAppShell({
  title = "ورزشکار",
  status = <Badge tone="warning">نمای پایه</Badge>,
  ...props
}: AppShellProps) {
  return (
    <RoleAppShell
      items={athleteNavItems}
      status={status}
      title={title}
      {...props}
    />
  );
}

export function AdminShell({
  children,
  className,
  status = <Badge tone="neutral">Admin</Badge>,
  title = "مدیریت",
  ...props
}: AppShellProps) {
  return (
    <div className="min-h-dvh bg-background md:grid md:grid-cols-[16rem_1fr]" dir="rtl" {...props}>
      <aside className="border-b border-border bg-shell p-page md:min-h-dvh md:border-b-0 md:border-l">
        <div className="flex items-center justify-between gap-3 md:block">
          <p className="font-heading text-ql-card-title text-foreground">
            {title}
          </p>
          <div className="md:mt-3">{status}</div>
        </div>
        <nav className="mt-4 flex gap-2 overflow-x-auto md:grid">
          {adminNavItems.map((item) => (
            <Link
              className="min-h-10 shrink-0 rounded-control px-3 py-2 text-ql-body font-medium text-secondary hover:bg-surface-soft hover:text-foreground"
              href={item.href ?? "#"}
              key={item.label}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className={cn("min-w-0 px-page py-section", className)}>
        {children}
      </main>
    </div>
  );
}

