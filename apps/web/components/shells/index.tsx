import Link from "next/link";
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
  href: string;
  label: string;
};

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

const coachNavItems: NavItem[] = [
  { href: "/coach", label: "\u0627\u0645\u0631\u0648\u0632" },
  { href: "/coach/athletes", label: "\u0648\u0631\u0632\u0634\u06a9\u0627\u0631\u0627\u0646" },
  { href: "/coach/sessions", label: "\u062c\u0644\u0633\u0627\u062a" },
  { href: "/coach/messages", label: "\u067e\u06cc\u0627\u0645\u200c\u0647\u0627" },
  { href: "/coach/more", label: "\u0628\u06cc\u0634\u062a\u0631" }
];

const athleteNavItems: NavItem[] = [
  { href: "/athlete", label: "\u062e\u0627\u0646\u0647" },
  { href: "/athlete/sessions", label: "\u062c\u0644\u0633\u0627\u062a" },
  { href: "/athlete/payments", label: "\u067e\u0631\u062f\u0627\u062e\u062a\u200c\u0647\u0627" },
  { href: "/athlete/messages", label: "\u067e\u06cc\u0627\u0645\u200c\u0647\u0627" },
  { href: "/athlete/more", label: "\u0628\u06cc\u0634\u062a\u0631" }
];

const adminNavItems: NavItem[] = [
  { href: "/admin", label: "\u0645\u0631\u0648\u0631" },
  { href: "/admin/reviews", label: "\u0628\u0631\u0631\u0633\u06cc\u200c\u0647\u0627" },
  { href: "/admin/users", label: "\u06a9\u0627\u0631\u0628\u0631\u0627\u0646" }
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
      className={cn(
        "flex min-h-dvh w-full px-4 py-6 sm:px-6 md:grid md:place-items-center md:py-section"
      )}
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
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2 shadow-surface md:hidden">
      <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
        {items.map((item) => (
          <Link
            className="flex min-h-12 items-center justify-center rounded-control px-1 text-center text-ql-meta font-semibold text-secondary"
            href={item.href}
            key={item.href}
          >
            {item.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

function DesktopSidebar({
  items,
  title
}: {
  items: NavItem[];
  title: ReactNode;
}) {
  return (
    <aside className="hidden min-h-dvh w-64 border-l border-border bg-shell p-page md:block">
      <div className="mb-section">
        <p className="font-heading text-ql-card-title text-foreground">{title}</p>
      </div>
      <nav className="grid gap-2">
        {items.map((item) => (
          <Link
            className="rounded-control px-3 py-2 text-ql-body font-medium text-secondary hover:bg-surface-soft hover:text-foreground"
            href={item.href}
            key={item.href}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </aside>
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
    <div className="min-h-dvh bg-background md:flex" {...props}>
      <DesktopSidebar items={items} title={title} />
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 border-b border-border bg-background/95 px-page py-3">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
            <p className="font-heading text-ql-card-title text-foreground">
              {title}
            </p>
            {status ? <div className="shrink-0">{status}</div> : null}
          </div>
        </header>
        <main
          className={cn(
            "mx-auto min-h-dvh max-w-5xl px-page py-section pb-24 md:pb-section",
            className
          )}
        >
          {children}
        </main>
      </div>
      <MobileBottomNav items={items} />
    </div>
  );
}

export function CoachAppShell({
  title = "\u0645\u0631\u0628\u06cc",
  status = <Badge tone="warning">{"\u0646\u0645\u0627\u06cc \u067e\u0627\u06cc\u0647"}</Badge>,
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
  title = "\u0648\u0631\u0632\u0634\u06a9\u0627\u0631",
  status = <Badge tone="warning">{"\u0646\u0645\u0627\u06cc \u067e\u0627\u06cc\u0647"}</Badge>,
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
  title = "\u0645\u062f\u06cc\u0631\u06cc\u062a",
  ...props
}: AppShellProps) {
  return (
    <div className="min-h-dvh bg-background md:grid md:grid-cols-[16rem_1fr]" {...props}>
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
              href={item.href}
              key={item.href}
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
