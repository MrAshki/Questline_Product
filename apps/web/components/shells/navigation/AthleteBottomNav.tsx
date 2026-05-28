"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavIcon } from "./icons";
import type { RoleNavItem } from "./types";

export const athleteBottomNavItems: RoleNavItem[] = [
  { href: "/athlete/dashboard", icon: "home", label: "خانه" },
  { href: "/athlete/calendar", icon: "calendar", label: "تقویم" },
  { href: "/athlete/quests", icon: "dashboard", label: "کوئست‌ها" },
  { href: "/athlete/settings", icon: "more-horizontal", label: "بیشتر" }
];

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function isAthleteNavItemActive(pathname: string, item: RoleNavItem) {
  if (item.href === "/athlete/dashboard") {
    return pathname === "/athlete" || pathname === "/athlete/dashboard";
  }

  if (item.href === "/athlete/calendar") {
    return pathname === "/athlete/calendar" || pathname.startsWith("/athlete/calendar/");
  }

  if (item.href === "/athlete/quests") {
    return (
      pathname === "/athlete/quests" ||
      pathname.startsWith("/athlete/quests/") ||
      pathname === "/athlete/sessions" ||
      pathname.startsWith("/athlete/sessions/")
    );
  }

  if (item.href === "/athlete/settings") {
    return (
      pathname === "/athlete/settings" ||
      pathname === "/athlete/profile" ||
      pathname.startsWith("/athlete/profile/")
    );
  }

  return pathname === item.href;
}

function AthleteNavLink({
  item,
  pathname
}: {
  item: RoleNavItem;
  pathname: string;
}) {
  const isActive = isAthleteNavItemActive(pathname, item);

  return (
    <Link
      aria-current={isActive ? "page" : undefined}
      aria-label={item.label}
      className={cn(
        "grid min-w-14 place-items-center gap-1 rounded-control px-2 py-1.5 text-secondary transition-colors",
        "hover:bg-surface-soft hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/45",
        isActive && "bg-accent/10 text-accent"
      )}
      href={item.href}
      title={item.label}
    >
      <NavIcon className="size-5" name={item.icon} />
      <span className="text-[11px] font-semibold leading-4">{item.label}</span>
    </Link>
  );
}

export function AthleteBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="ناوبری ورزشکار"
      className="ql-athlete-bottom-nav fixed inset-x-0 bottom-0 z-40"
    >
      <div className="ql-role-bottom-nav-shell border-t border-border/75 bg-surface/95 shadow-nav backdrop-blur">
        <div className="mx-auto grid w-full max-w-[480px] grid-cols-4 items-center justify-items-center gap-1 px-3 pb-[max(env(safe-area-inset-bottom),0.45rem)] pt-2">
          {athleteBottomNavItems.map((item) => (
            <AthleteNavLink item={item} key={item.href} pathname={pathname} />
          ))}
        </div>
      </div>
    </nav>
  );
}
