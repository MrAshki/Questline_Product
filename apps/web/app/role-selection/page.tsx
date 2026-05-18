"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { RoleSelectionGuard } from "../../components/auth";
import { AuthShell } from "../../components/shells";
import { Badge, Button, Card, PageHeader, Toast } from "../../components/ui";
import {
  getCoachVerificationStatus,
  selectRole,
  type SafeUser,
  type UserRole
} from "../../lib/auth-client";
import { updateStoredUser } from "../../lib/auth-storage";

type SelectableRole = Extract<UserRole, "COACH" | "ATHLETE">;

const copy = {
  kicker: "انتخاب نقش",
  title: "نقش خودت را انتخاب کن",
  subtitle: "این انتخاب مسیر اولیه حساب تو را مشخص می‌کند.",
  submitLoading: "در حال ثبت نقش...",
  successTitle: "نقش ثبت شد",
  coachSuccess: "مسیر مربی آماده است.",
  athleteSuccess: "مسیر ورزشکار آماده است.",
  coachAction: "رفتن به مسیر مربی",
  athleteAction: "رفتن به خانه ورزشکار",
  login: "رفتن به ورود",
  back: "بازگشت به خانه",
  errorTitle: "خطا",
  roleError: "ثبت نقش انجام نشد."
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
    description: "برای دیدن دعوت‌ها، جلسات، پرداخت‌ها و پیام‌های مربی."
  }
];

export default function RoleSelectionPage() {
  return (
    <AuthShell>
      <div className="flex flex-1 flex-col justify-center gap-section py-4" dir="rtl">
        <PageHeader
          description={copy.subtitle}
          kicker={copy.kicker}
          title={copy.title}
        />

        <RoleSelectionGuard>
          {({ accessToken, user }) => (
            <RoleSelectionContent accessToken={accessToken} user={user} />
          )}
        </RoleSelectionGuard>

        <div className="flex items-center justify-between gap-3 text-ql-body font-medium text-secondary">
          <Link href="/login">{copy.login}</Link>
          <Link href="/">{copy.back}</Link>
        </div>
      </div>
    </AuthShell>
  );
}

function RoleSelectionContent({
  accessToken,
  user
}: {
  accessToken: string;
  user: SafeUser | null;
}) {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState<SelectableRole | null>(null);
  const [successRole, setSuccessRole] = useState<UserRole | null>(
    user?.role ?? null
  );
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSelectRole(role: SelectableRole) {
    setSelectedRole(role);
    setError("");
    setIsSubmitting(true);

    try {
      const result = await selectRole(accessToken, role);
      updateStoredUser(result.user);
      setSuccessRole(result.user.role);

      if (result.user.role === "COACH") {
        await routeCoachByVerification(accessToken, router.replace);
        return;
      }

      if (result.user.role === "ATHLETE") {
        router.replace("/athlete/dashboard");
      }
    } catch (roleError) {
      setError(roleError instanceof Error ? roleError.message : copy.roleError);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCoachAction() {
    setError("");
    setIsSubmitting(true);

    try {
      await routeCoachByVerification(accessToken, router.push);
    } catch (roleError) {
      setError(roleError instanceof Error ? roleError.message : copy.roleError);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      {error ? (
        <Toast description={error} title={copy.errorTitle} tone="danger" />
      ) : null}

      {successRole ? (
        <Card className="border-success/30 bg-success/10">
          <Badge tone="success">{copy.successTitle}</Badge>
          <p className="mt-3 text-ql-card-title text-foreground">
            {readRoleSuccessMessage(successRole)}
          </p>
          {successRole === "COACH" ? (
            <div className="mt-4">
              <Button
                className="w-full"
                disabled={isSubmitting}
                onClick={() => void handleCoachAction()}
              >
                {isSubmitting ? copy.submitLoading : copy.coachAction}
              </Button>
            </div>
          ) : null}
          {successRole === "ATHLETE" ? (
            <div className="mt-4">
              <Button
                className="w-full"
                disabled={isSubmitting}
                onClick={() => router.push("/athlete/dashboard")}
              >
                {copy.athleteAction}
              </Button>
            </div>
          ) : null}
        </Card>
      ) : null}

      {!successRole ? (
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
    </>
  );
}

async function routeCoachByVerification(
  accessToken: string,
  navigate: (href: string) => void
) {
  const status = await getCoachVerificationStatus(accessToken);

  navigate(
    status.verification.status === "APPROVED"
      ? "/coach/dashboard"
      : "/coach/verification"
  );
}

function readRoleSuccessMessage(role: UserRole | null | undefined) {
  if (role === "COACH") {
    return copy.coachSuccess;
  }

  if (role === "ATHLETE") {
    return copy.athleteSuccess;
  }

  return "";
}
