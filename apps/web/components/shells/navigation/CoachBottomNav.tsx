"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { getStoredUser } from "../../../lib/auth-storage";
import { ProfileAvatar } from "../../profile/ProfileAvatar";
import { NavIcon } from "./icons";
import type { RoleNavItem } from "./types";

type StoredAccount = {
  avatarUrl: string | null;
  displayName: string | null;
};

const coachNavItems: RoleNavItem[] = [
  { href: "/coach/dashboard", icon: "home", label: "امروز" },
  { href: "/coach/calendar", icon: "calendar", label: "تقویم" },
  { href: "/coach/operations", icon: "dashboard", label: "عملیات مربی" }
];

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function readStoredAccount(): StoredAccount {
  const user = getStoredUser();

  return {
    avatarUrl: user?.avatarUrl ?? null,
    displayName: user?.displayName ?? null
  };
}

function useStoredAccount() {
  const [account, setAccount] = useState<StoredAccount>({
    avatarUrl: null,
    displayName: null
  });

  useEffect(() => {
    function refreshAccount() {
      setAccount(readStoredAccount());
    }

    refreshAccount();
    window.addEventListener("storage", refreshAccount);

    return () => {
      window.removeEventListener("storage", refreshAccount);
    };
  }, []);

  return account;
}

function isCoachNavItemActive(pathname: string, item: RoleNavItem) {
  if (item.href === "/coach/dashboard") {
    return pathname === "/coach/dashboard";
  }

  if (item.href === "/coach/calendar") {
    return pathname === "/coach/calendar" || pathname.startsWith("/coach/calendar/");
  }

  if (item.href === "/coach/operations") {
    return (
      pathname === "/coach/operations" ||
      pathname === "/coach/quests" ||
      (pathname.startsWith("/coach/quests/") && pathname !== "/coach/quests/new")
    );
  }

  return pathname === item.href;
}

function CoachNavIconLink({
  item,
  pathname
}: {
  item: RoleNavItem;
  pathname: string;
}) {
  const isActive = isCoachNavItemActive(pathname, item);

  return (
    <Link
      aria-current={isActive ? "page" : undefined}
      aria-label={item.label}
      className={cn(
        "relative grid min-h-11 min-w-11 place-items-center rounded-full text-secondary transition-colors",
        "hover:bg-surface-soft hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/45",
        isActive && "bg-accent/10 text-accent"
      )}
      href={item.href}
      title={item.label}
    >
      <NavIcon className="size-[1.35rem]" name={item.icon} />
    </Link>
  );
}

function CreateQuestAction({ pathname }: { pathname: string }) {
  const isActive = pathname === "/coach/quests/new";

  return (
    <Link
      aria-current={isActive ? "page" : undefined}
      aria-label="ایجاد کوئست"
      className={cn(
        "ql-coach-create-quest relative grid size-12 place-items-center rounded-full transition-transform",
        "hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/35",
        isActive && "ring-2 ring-accent/25"
      )}
      href="/coach/quests/new"
      title="ایجاد کوئست"
    >
      <span
        aria-hidden="true"
        className="ql-coach-create-mark relative grid size-9 place-items-center rounded-full"
      >
        <svg
          className="ql-coach-create-plus-icon size-6"
          fill="none"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M12 5v14M5 12h14"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.9"
          />
        </svg>
      </span>
    </Link>
  );
}

function ProfileNavLink({
  avatarUrl,
  displayName,
  pathname
}: StoredAccount & {
  pathname: string;
}) {
  const isActive = pathname === "/coach/profile" || pathname.startsWith("/coach/profile/");

  return (
    <Link
      aria-current={isActive ? "page" : undefined}
      aria-label="پروفایل"
      className={cn(
        "grid min-h-11 min-w-11 place-items-center rounded-full transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/45",
        isActive && "bg-accent/10"
      )}
      href="/coach/profile"
      title="پروفایل"
    >
      <ProfileAvatar
        avatarUrl={avatarUrl}
        className={cn("size-9 text-sm ring-0 shadow-none", isActive && "border-accent text-accent")}
        imageAlt="پروفایل"
        name={displayName}
      />
    </Link>
  );
}

export function CoachBottomNav() {
  const pathname = usePathname();
  const account = useStoredAccount();
  const [todayItem, calendarItem, operationsItem] = coachNavItems;

  return (
    <nav
      aria-label="ناوبری مربی"
      className="ql-coach-bottom-nav fixed inset-x-0 bottom-0 z-40"
    >
      <div className="ql-role-bottom-nav-shell border-t border-border/75 bg-surface/95 shadow-nav backdrop-blur">
        <div className="mx-auto grid h-[4.35rem] w-full max-w-[480px] grid-cols-5 items-center justify-items-center px-4 pb-[max(env(safe-area-inset-bottom),0.45rem)] pt-2">
          <CoachNavIconLink item={todayItem} pathname={pathname} />
          <CoachNavIconLink item={calendarItem} pathname={pathname} />
          <CreateQuestAction pathname={pathname} />
          <CoachNavIconLink item={operationsItem} pathname={pathname} />
          <ProfileNavLink
            avatarUrl={account.avatarUrl}
            displayName={account.displayName}
            pathname={pathname}
          />
        </div>
      </div>
    </nav>
  );
}
