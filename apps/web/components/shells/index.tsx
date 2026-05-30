"use client";

import Link from "next/link";
import { useEffect, useState, type HTMLAttributes, type ReactNode } from "react";
import { LanguageSwitcher } from "../i18n/LanguageSwitcher";
import { getStoredUser } from "../../lib/auth-storage";
import {
  AdminBottomNav,
  AthleteBottomNav,
  CoachBottomNav,
  NavIcon
} from "./navigation";

type ShellProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
};

type AppShellProps = ShellProps & {
  title?: ReactNode;
  status?: ReactNode;
  maxWidth?: "mobile" | "content" | "wide";
};

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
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
          "relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-background md:min-h-[760px] md:overflow-hidden md:rounded-[2rem] md:shadow-surface",
          className
        )}
      >
        <div className="absolute right-4 top-3 z-10">
          <LanguageSwitcher />
        </div>
        {children}
      </div>
    </main>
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
        <div className="flex shrink-0 items-center gap-2">
          <LanguageSwitcher />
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
      </div>
    </header>
  );
}

function resolveWidthClass(maxWidth: NonNullable<AppShellProps["maxWidth"]>) {
  return maxWidth === "mobile"
    ? "max-w-[480px]"
    : maxWidth === "wide"
      ? "max-w-5xl"
      : "max-w-3xl";
}

function RoleAppShell({
  bottomNav,
  children,
  className,
  fallbackName,
  maxWidth = "content",
  reserveBottomNavSpace = false,
  settingsHref,
  status,
  title,
  ...props
}: AppShellProps & {
  bottomNav?: ReactNode;
  fallbackName: string;
  reserveBottomNavSpace?: boolean;
  settingsHref: string;
}) {
  void status;
  void title;

  const widthClass = resolveWidthClass(maxWidth);

  return (
    <div className="ql-auth-background min-h-dvh bg-background" dir="rtl" {...props}>
      <AccountTopRow
        fallbackName={fallbackName}
        settingsHref={settingsHref}
        widthClass={widthClass}
      />
      <main
        className={cn(
          "mx-auto flex min-h-[calc(100dvh-52px)] flex-col px-4 pt-2 sm:px-5",
          reserveBottomNavSpace ? "pb-28" : "pb-8",
          widthClass,
          className
        )}
      >
        {children}
      </main>
      {bottomNav}
    </div>
  );
}

export function CoachAppShell({ title, status, ...props }: AppShellProps) {
  return (
    <RoleAppShell
      bottomNav={<CoachBottomNav />}
      fallbackName="مربی QuestLine"
      maxWidth="mobile"
      reserveBottomNavSpace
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
      bottomNav={<AthleteBottomNav />}
      fallbackName="ورزشکار QuestLine"
      maxWidth="mobile"
      reserveBottomNavSpace
      settingsHref="/athlete/settings"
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

  const widthClass = resolveWidthClass(maxWidth);

  return (
    <div className="ql-auth-background min-h-dvh bg-background" dir="rtl" {...props}>
      <AccountTopRow
        fallbackName="مدیر QuestLine"
        settingsHref="/admin/settings"
        widthClass={widthClass}
      />
      <main className={cn("mx-auto min-w-0 px-4 pb-8 pt-2 sm:px-5", widthClass, className)}>
        {children}
      </main>
      <AdminBottomNav />
    </div>
  );
}
