"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { RoleSelectionGuard } from "../../components/auth";
import { AuthShell } from "../../components/shells";
import { Badge, Button, Card, PageHeader, Toast } from "../../components/ui";
import {
  selectRole,
  type SafeUser,
  type UserRole
} from "../../lib/auth-client";
import { updateStoredUser } from "../../lib/auth-storage";
import { LocaleDir } from "../../components/i18n/LocaleDir";
import { useTranslations } from "../../lib/i18n/useTranslations";

type SelectableRole = Extract<UserRole, "COACH" | "ATHLETE">;

export default function RoleSelectionPage() {
  const t = useTranslations("roleSelection");

  return (
    <AuthShell>
      <LocaleDir className="flex flex-1 flex-col justify-center gap-4 py-3">
        <PageHeader
          description={t("subtitle")}
          kicker={t("kicker")}
          title={t("title")}
        />

        <RoleSelectionGuard>
          {({ accessToken, user }) => (
            <RoleSelectionContent accessToken={accessToken} user={user} />
          )}
        </RoleSelectionGuard>

        <div className="flex items-center justify-between gap-3 text-ql-body font-medium text-secondary">
          <Link href="/login">{t("login")}</Link>
          <Link href="/">{t("back")}</Link>
        </div>
      </LocaleDir>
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
  const t = useTranslations("roleSelection");
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState<SelectableRole | null>(null);
  const [successRole, setSuccessRole] = useState<UserRole | null>(
    user?.role ?? null
  );
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const roles: Array<{ value: SelectableRole; title: string; description: string }> = [
    { value: "COACH", title: t("coachRoleTitle"), description: t("coachRoleDescription") },
    { value: "ATHLETE", title: t("athleteRoleTitle"), description: t("athleteRoleDescription") }
  ];

  function roleSuccessMessage(role: UserRole | null | undefined): string {
    if (role === "COACH") return t("coachSuccess");
    if (role === "ATHLETE") return t("athleteSuccess");
    return "";
  }

  async function handleSelectRole(role: SelectableRole) {
    setSelectedRole(role);
    setError("");
    setIsSubmitting(true);

    try {
      const result = await selectRole(accessToken, role);
      updateStoredUser(result.user);
      setSuccessRole(result.user.role);

      if (result.user.role === "COACH") {
        router.replace("/coach/dashboard");
        return;
      }

      if (result.user.role === "ATHLETE") {
        router.replace("/athlete/dashboard");
      }
    } catch (roleError) {
      setError(roleError instanceof Error ? roleError.message : t("roleError"));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      {error ? (
        <Toast description={error} title={t("errorTitle")} tone="danger" />
      ) : null}

      {successRole ? (
        <Card className="border-success/30 bg-success/10">
          <Badge tone="success">{t("successTitle")}</Badge>
          <p className="mt-3 text-ql-card-title text-foreground">
            {roleSuccessMessage(successRole)}
          </p>
          {successRole === "COACH" ? (
            <div className="mt-4">
              <Button
                className="w-full"
                disabled={isSubmitting}
                onClick={() => router.push("/coach/dashboard")}
              >
                {t("coachAction")}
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
                {t("athleteAction")}
              </Button>
            </div>
          ) : null}
        </Card>
      ) : null}

      {!successRole ? (
        <div className="grid gap-2.5">
          {roles.map((role) => {
            const isSelected = selectedRole === role.value;

            return (
              <button
                className="min-h-[4.75rem] rounded-card border border-border/90 bg-surface p-card text-right shadow-surface transition-colors disabled:cursor-not-allowed disabled:opacity-60 data-[selected=true]:border-action data-[selected=true]:bg-accent/5"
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
                  {isSubmitting && isSelected ? t("submitLoading") : role.description}
                </span>
              </button>
            );
          })}
        </div>
      ) : null}
    </>
  );
}

