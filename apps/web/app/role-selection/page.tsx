"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthShell } from "../../components/shells";
import {
  Badge,
  Card,
  PageHeader,
  Toast
} from "../../components/ui";
import { selectRole, UserRole } from "../../lib/auth-client";
import {
  getAccessToken,
  getStoredUser,
  updateStoredUser
} from "../../lib/auth-storage";

type SelectableRole = Extract<UserRole, "COACH" | "ATHLETE">;

const copy = {
  kicker: "انتخاب نقش",
  title: "نقش خودت را انتخاب کن",
  subtitle: "این انتخاب مسیر اولیه حساب تو را مشخص می‌کند.",
  loading: "در حال بررسی حساب...",
  submitLoading: "در حال ثبت نقش...",
  successTitle: "نقش ثبت شد",
  coachSuccess: "مسیر تایید مربی در مرحله بعدی فعال می‌شود.",
  athleteSuccess: "داشبورد ورزشکار در مرحله بعدی فعال می‌شود.",
  login: "رفتن به ورود",
  back: "بازگشت به خانه",
  holdingText: "فعلا می‌توانی همین صفحه را نگه داری تا مسیر بعدی ساخته شود."
};

const roles: Array<{
  value: SelectableRole;
  title: string;
  description: string;
}> = [
  {
    value: "COACH",
    title: "مربی",
    description: "برای مدیریت ورزشکاران، جلسات و حضور و غیاب."
  },
  {
    value: "ATHLETE",
    title: "ورزشکار",
    description: "برای دیدن جلسات، پرداخت‌ها و پیام‌های مربی."
  }
];

export default function RoleSelectionPage() {
  const router = useRouter();
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [selectedRole, setSelectedRole] = useState<SelectableRole | null>(null);
  const [successMessage, setSuccessMessage] = useState("");
  const [error, setError] = useState("");
  const [isReady, setIsReady] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const storedAccessToken = getAccessToken();
    const user = getStoredUser();

    if (!storedAccessToken) {
      router.replace("/login");
      return;
    }

    setAccessToken(storedAccessToken);

    if (user?.role === "COACH") {
      setSuccessMessage(copy.coachSuccess);
    }

    if (user?.role === "ATHLETE") {
      setSuccessMessage(copy.athleteSuccess);
    }

    setIsReady(true);
  }, [router]);

  async function handleSelectRole(role: SelectableRole) {
    if (!accessToken) {
      router.replace("/login");
      return;
    }

    setSelectedRole(role);
    setError("");
    setIsSubmitting(true);

    try {
      const result = await selectRole(accessToken, role);
      updateStoredUser(result.user);
      setSuccessMessage(
        role === "COACH" ? copy.coachSuccess : copy.athleteSuccess
      );
    } catch (roleError) {
      setError(
        roleError instanceof Error ? roleError.message : "ثبت نقش انجام نشد."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell>
      <div className="flex flex-1 flex-col justify-center gap-section py-4">
        <PageHeader
          description={copy.subtitle}
          kicker={copy.kicker}
          title={copy.title}
        />

        {!isReady ? (
          <Card>
            <p className="text-ql-body text-secondary">{copy.loading}</p>
          </Card>
        ) : null}

        {error ? <Toast description={error} title="خطا" tone="danger" /> : null}

        {successMessage ? (
          <Card className="border-success/30 bg-success/10">
            <Badge tone="success">{copy.successTitle}</Badge>
            <p className="mt-3 text-ql-card-title text-foreground">
              {successMessage}
            </p>
            <p className="mt-2 text-ql-body text-secondary">
              {copy.holdingText}
            </p>
          </Card>
        ) : null}

        {isReady && !successMessage ? (
          <div className="grid gap-3">
            {roles.map((role) => {
              const isSelected = selectedRole === role.value;

              return (
                <button
                  className="min-h-24 rounded-card border border-border/90 bg-surface p-card text-right shadow-surface transition-colors disabled:cursor-not-allowed disabled:opacity-60 data-[selected=true]:border-action data-[selected=true]:bg-surface-soft"
                  data-selected={isSelected}
                  disabled={isSubmitting}
                  key={role.value}
                  onClick={() => void handleSelectRole(role.value)}
                  type="button"
                >
                  <span className="block text-ql-card-title text-foreground">
                    {role.title}
                  </span>
                  <span className="mt-2 block text-ql-body text-secondary">
                    {isSubmitting && isSelected
                      ? copy.submitLoading
                      : role.description}
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}

        <div className="flex items-center justify-between gap-3 text-ql-body font-medium text-secondary">
          <Link href="/login">{copy.login}</Link>
          <Link href="/">{copy.back}</Link>
        </div>
      </div>
    </AuthShell>
  );
}
