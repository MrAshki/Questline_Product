"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { HTMLAttributes, ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { Badge } from "../ui";

type ShellProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
};

type AppShellProps = ShellProps & {
  title?: ReactNode;
  status?: ReactNode;
};

type CoachNavIconName =
  | "calendar-days"
  | "users"
  | "calendar-clock"
  | "message-circle"
  | "more-horizontal";

type NavItem = {
  href?: string;
  label: string;
  disabled?: boolean;
  icon?: CoachNavIconName;
};

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

const coachNavItems: NavItem[] = [
  { href: "/coach/dashboard", icon: "calendar-days", label: "امروز" },
  { href: "/coach/athletes", icon: "users", label: "ورزشکاران" },
  { href: "/coach/sessions", icon: "calendar-clock", label: "جلسات" },
  { disabled: true, icon: "message-circle", label: "پیام‌ها" },
  { href: "/coach/verification", icon: "more-horizontal", label: "بیشتر" }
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

const coachIconPaths: Record<
  CoachNavIconName,
  { path: string; strokeWidth?: string }
> = {
  "calendar-clock": {
    path: "M8 2v4M16 2v4M3.5 9.5h17M8 21H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2.5M17 14v3l2 1M22 17a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z"
  },
  "calendar-days": {
    path: "M8 2v4M16 2v4M3.5 9.5h17M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"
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

function CoachNavIcon({ className, name }: { className?: string; name: CoachNavIconName }) {
  const icon = coachIconPaths[name];

  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      height="20"
      viewBox="0 0 24 24"
      width="20"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d={icon.path}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={icon.strokeWidth ?? "1.8"}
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

function CoachFloatingNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const [isVisible, setIsVisible] = useState(true);
  const lastScrollY = useRef(0);
  const ticking = useRef(false);

  useEffect(() => {
    lastScrollY.current = window.scrollY;

    function updateNavVisibility() {
      const currentScrollY = window.scrollY;
      const scrollDelta = currentScrollY - lastScrollY.current;

      if (currentScrollY < 24) {
        setIsVisible(true);
      } else if (Math.abs(scrollDelta) > 8) {
        setIsVisible(scrollDelta < 0);
      }

      lastScrollY.current = currentScrollY;
      ticking.current = false;
    }

    function handleScroll() {
      if (!ticking.current) {
        window.requestAnimationFrame(updateNavVisibility);
        ticking.current = true;
      }
    }

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  return (
    <nav
      aria-label="ناوبری مربی"
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(env(safe-area-inset-bottom),0.75rem)] transition-transform duration-300 ease-out",
        isVisible ? "translate-y-0" : "translate-y-[calc(100%+1rem)]"
      )}
    >
      <div className="grid w-[min(68vw,19rem)] min-w-60 grid-cols-5 items-center gap-1 rounded-full border border-border/80 bg-surface/95 p-1.5 shadow-[0_18px_45px_rgba(15,23,42,0.18)] backdrop-blur">
        {items.map((item) => {
          const isActive =
            Boolean(item.href) &&
            (pathname === item.href ||
              (item.href === "/coach/athletes" &&
                pathname.startsWith("/coach/athletes/")));
          const label = item.disabled
            ? `${item.label}، به‌زودی`
            : item.label;

          if (item.disabled) {
            return (
              <button
                aria-label={label}
                className="relative flex h-11 cursor-not-allowed items-center justify-center rounded-full text-muted opacity-70"
                disabled
                key={item.label}
                title={label}
                type="button"
              >
                {item.icon ? (
                  <CoachNavIcon className="size-5" name={item.icon} />
                ) : null}
                <span className="absolute -top-0.5 rounded-full bg-muted/15 px-1 text-[8px] font-semibold leading-3 text-muted">
                  به‌زودی
                </span>
              </button>
            );
          }

          return (
            <Link
              aria-current={isActive ? "page" : undefined}
              aria-label={label}
              className={cn(
                "flex h-11 items-center justify-center rounded-full text-secondary transition-colors duration-200 hover:bg-surface-soft hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
                isActive && "bg-action/10 text-action shadow-inner"
              )}
              href={item.href ?? "#"}
              key={item.label}
              title={label}
            >
              {item.icon ? (
                <CoachNavIcon className="size-5" name={item.icon} />
              ) : null}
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
  navigation,
  status,
  title,
  ...props
}: AppShellProps & { items: NavItem[]; navigation?: ReactNode }) {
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
          "mx-auto flex min-h-[calc(100dvh-57px)] max-w-3xl flex-col px-4 py-4 pb-32 sm:px-6",
          className
        )}
      >
        {children}
      </main>
      {navigation ?? <MobileBottomNav items={items} />}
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
      navigation={<CoachFloatingNav items={coachNavItems} />}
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

