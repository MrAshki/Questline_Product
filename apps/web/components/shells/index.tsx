"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type HTMLAttributes, type ReactNode } from "react";
import { getStoredUser } from "../../lib/auth-storage";

type ShellProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
};

type AppShellProps = ShellProps & {
  title?: ReactNode;
  status?: ReactNode;
  maxWidth?: "mobile" | "content" | "wide";
};

type NavIconName =
  | "calendar-days"
  | "users"
  | "calendar-clock"
  | "message-circle"
  | "more-horizontal"
  | "home"
  | "credit-card";

type NavItem = {
  href?: string;
  label: string;
  disabled?: boolean;
  icon?: NavIconName;
};

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

const coachNavItems: NavItem[] = [
  { href: "/coach/dashboard", icon: "home", label: "امروز" },
  { href: "/coach/athletes", icon: "users", label: "ورزشکاران" },
  { href: "/coach/quests", icon: "calendar-days", label: "جلسات" },
  { disabled: true, icon: "message-circle", label: "پیام‌ها" },
  { href: "/coach/operations", icon: "more-horizontal", label: "بیشتر" }
];

const athleteNavItems: NavItem[] = [
  { href: "/athlete/dashboard", icon: "home", label: "خانه" },
  { href: "/athlete/calendar", icon: "calendar-days", label: "تقویم" },
  { href: "/athlete/sessions", icon: "calendar-days", label: "جلسات" },
  { href: "/athlete/quests", icon: "calendar-clock", label: "کوئست‌ها" },
  { disabled: true, icon: "message-circle", label: "پیام‌ها" },
  { disabled: true, icon: "more-horizontal", label: "بیشتر" }
];

const navIconPaths: Record<NavIconName, { path: string; strokeWidth?: string }> = {
  "calendar-clock": {
    path: "M8 2v4M16 2v4M3.5 9.5h17M8 21H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2.5M17 14v3l2 1M22 17a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z"
  },
  "calendar-days": {
    path: "M8 2v4M16 2v4M3.5 9.5h17M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"
  },
  "credit-card": {
    path: "M3.5 7.5h17M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 15h4"
  },
  home: {
    path: "M3.5 11.5 12 4l8.5 7.5M5.5 10.5V20h13v-9.5M9.5 20v-5h5v5"
  },
  "message-circle": {
    path: "M21 11.5a8.4 8.4 0 0 1-8.6 8.3 9.2 9.2 0 0 1-3.2-.6L4 21l1.8-4.7A8 8 0 0 1 4 11.5a8.5 8.5 0 0 1 17 0Z"
  },
  "more-horizontal": {
    path: "M5 12h.01M12 12h.01M19 12h.01",
    strokeWidth: "3"
  },
  users: {
    path: "M16 20a4 4 0 0 0-8 0M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM22 20a3.5 3.5 0 0 0-5.2-3M17 5.2a3 3 0 0 1 0 5.6M2 20a3.5 3.5 0 0 1 5.2-3M7 5.2a3 3 0 0 0 0 5.6"
  }
};

function NavIcon({ className, name }: { className?: string; name: NavIconName }) {
  const icon = navIconPaths[name];

  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      height="22"
      viewBox="0 0 24 24"
      width="22"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d={icon.path}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={icon.strokeWidth ?? "1.9"}
      />
    </svg>
  );
}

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
      className="flex min-h-dvh w-full bg-background md:grid md:place-items-center md:p-6"
      {...props}
    >
      <div
        className={cn(
          "mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-background md:min-h-[760px] md:overflow-hidden md:rounded-[2rem] md:shadow-surface",
          className
        )}
      >
        {children}
      </div>
    </main>
  );
}

function isNavItemActive(pathname: string, item: NavItem) {
  if (!item.href) {
    return false;
  }

  if (pathname === item.href) {
    return true;
  }

  return (
    (item.href === "/coach/athletes" &&
      pathname.startsWith("/coach/athletes/")) ||
    (item.href === "/coach/calendar" &&
      pathname.startsWith("/coach/calendar/")) ||
    (item.href === "/coach/quests" &&
      pathname.startsWith("/coach/quests/")) ||
    (item.href === "/athlete/calendar" &&
      pathname.startsWith("/athlete/calendar/")) ||
    (item.href === "/athlete/sessions" &&
      pathname.startsWith("/athlete/sessions/")) ||
    (item.href === "/athlete/quests" && pathname.startsWith("/athlete/quests/"))
  );
}

function MobileBottomNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-white/96 px-4 pb-[max(env(safe-area-inset-bottom),0.55rem)] pt-2 shadow-nav backdrop-blur">
      <div
        className="mx-auto grid max-w-[560px] gap-0.5"
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
      >
        {items.map((item) => {
          const isActive = isNavItemActive(pathname, item);
          const label = item.disabled ? `${item.label}، به‌زودی` : item.label;
          const content = (
            <>
              {isActive ? (
                <span className="absolute top-0 h-1 w-5 rounded-full bg-accent" />
              ) : null}
              {item.icon ? <NavIcon className="size-5" name={item.icon} /> : null}
              <span className="mt-1 truncate text-[11px] font-semibold leading-4">
                {item.label}
              </span>
            </>
          );

          if (item.disabled) {
            return (
              <button
                aria-label={label}
                className="relative flex min-h-[3.25rem] cursor-not-allowed flex-col items-center justify-center px-1 text-center text-muted opacity-55"
                disabled
                key={item.label}
                title={label}
                type="button"
              >
                {content}
              </button>
            );
          }

          return (
            <Link
              aria-current={isActive ? "page" : undefined}
              aria-label={label}
              className={cn(
                "relative flex min-h-[3.25rem] flex-col items-center justify-center px-1 text-center text-secondary transition-colors",
                isActive && "text-accent"
              )}
              href={item.href ?? "#"}
              key={item.label}
              title={label}
            >
              {content}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

function readAccountName(fallbackName: string) {
  return getStoredUser()?.displayName?.trim() || fallbackName;
}

function useStoredAccountName(fallbackName: string) {
  const [accountName, setAccountName] = useState(fallbackName);

  useEffect(() => {
    function refreshAccountName() {
      setAccountName(readAccountName(fallbackName));
    }

    refreshAccountName();
    window.addEventListener("storage", refreshAccountName);

    return () => {
      window.removeEventListener("storage", refreshAccountName);
    };
  }, [fallbackName]);

  return accountName;
}

function AccountTopRow({
  fallbackName,
  settingsHref,
  widthClass
}: {
  fallbackName: string;
  settingsHref: string;
  widthClass: string;
}) {
  const accountName = useStoredAccountName(fallbackName);

  return (
    <header className="px-4 pt-3 sm:px-5">
      <div className={cn("mx-auto flex min-h-10 items-center justify-between gap-3", widthClass)}>
        <p className="min-w-0 truncate text-right font-heading text-sm font-bold text-foreground">
          {accountName}
        </p>
        <Link
          aria-label="تنظیمات حساب"
          className="grid size-9 shrink-0 place-items-center rounded-full text-secondary transition-colors hover:bg-surface hover:text-foreground"
          href={settingsHref}
          title="تنظیمات حساب"
        >
          <NavIcon className="size-5" name="more-horizontal" />
          <span className="sr-only">تنظیمات حساب</span>
        </Link>
      </div>
    </header>
  );
}

function RoleAppShell({
  children,
  className,
  fallbackName,
  items,
  maxWidth = "content",
  settingsHref,
  status,
  title,
  ...props
}: AppShellProps & {
  fallbackName: string;
  items: NavItem[];
  settingsHref: string;
}) {
  void status;
  void title;

  const widthClass =
    maxWidth === "mobile"
      ? "max-w-[480px]"
      : maxWidth === "wide"
        ? "max-w-5xl"
        : "max-w-3xl";

  return (
    <div className="min-h-dvh bg-background" dir="rtl" {...props}>
      <AccountTopRow
        fallbackName={fallbackName}
        settingsHref={settingsHref}
        widthClass={widthClass}
      />
      <main
        className={cn(
          "mx-auto flex min-h-[calc(100dvh-52px)] flex-col px-4 pb-24 pt-2 sm:px-5",
          widthClass,
          className
        )}
      >
        {children}
      </main>
      <MobileBottomNav items={items} />
    </div>
  );
}

export function CoachAppShell({ title, status, ...props }: AppShellProps) {
  return (
    <RoleAppShell
      fallbackName="مربی QuestLine"
      items={coachNavItems}
      maxWidth="mobile"
      settingsHref="/coach/profile/settings"
      status={status}
      title={title}
      {...props}
    />
  );
}

export function AthleteAppShell({
  title,
  status,
  ...props
}: AppShellProps) {
  return (
    <RoleAppShell
      fallbackName="ورزشکار QuestLine"
      items={athleteNavItems}
      maxWidth="mobile"
      settingsHref="/athlete/profile"
      status={status}
      title={title}
      {...props}
    />
  );
}

export function AdminShell({
  children,
  className,
  maxWidth = "wide",
  status,
  title,
  ...props
}: AppShellProps) {
  void status;
  void title;

  const widthClass =
    maxWidth === "mobile"
      ? "max-w-[480px]"
      : maxWidth === "wide"
        ? "max-w-5xl"
        : "max-w-3xl";

  return (
    <div className="min-h-dvh bg-background" dir="rtl" {...props}>
      <AccountTopRow
        fallbackName="مدیر QuestLine"
        settingsHref="/admin/settings"
        widthClass={widthClass}
      />
      <main className={cn("mx-auto min-w-0 px-4 pb-8 pt-2 sm:px-5", widthClass, className)}>
        {children}
      </main>
    </div>
  );
}
