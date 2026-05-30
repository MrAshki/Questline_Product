"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { AuthShell } from "../../components/shells";
import { Button, Card, Input, PageHeader, Toast } from "../../components/ui";
import { register } from "../../lib/auth-client";
import { clearAuthSession } from "../../lib/auth-storage";
import { LocaleDir } from "../../components/i18n/LocaleDir";
import { useTranslations } from "../../lib/i18n/useTranslations";

export default function RegisterPage() {
  const t = useTranslations("register");
  const router = useRouter();
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      await register({
        mobile: mobile.trim(),
        password,
        email: email.trim(),
        displayName: displayName.trim() || undefined
      });
      clearAuthSession();
      setIsSuccess(true);
      router.push("/login");
    } catch (registerError) {
      setError(
        registerError instanceof Error
          ? readFriendlyRegisterError(registerError.message, t("emailExists"), t("mobileExists"))
          : t("registerError")
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell>
      <LocaleDir className="flex flex-1 flex-col justify-center gap-4 py-3">
        <PageHeader
          description={t("subtitle")}
          kicker={t("kicker")}
          title={t("title")}
        />

        {isSuccess ? (
          <Toast
            description={t("successText")}
            title={t("successTitle")}
            tone="success"
          />
        ) : null}

        {error ? (
          <Toast description={error} title={t("errorTitle")} tone="danger" />
        ) : null}

        <Card>
          <form className="space-y-3" onSubmit={handleSubmit}>
            <label className="grid gap-2 text-ql-body font-medium text-foreground">
              {t("email")}
              <Input
                autoComplete="email"
                disabled={isSubmitting}
                inputMode="email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder={t("emailPlaceholder")}
                required
                type="email"
                value={email}
              />
            </label>
            <label className="grid gap-2 text-ql-body font-medium text-foreground">
              {t("mobile")}
              <Input
                autoComplete="tel"
                disabled={isSubmitting}
                inputMode="tel"
                onChange={(event) => setMobile(event.target.value)}
                placeholder={t("mobilePlaceholder")}
                required
                type="tel"
                value={mobile}
              />
              <span className="text-ql-meta text-muted">{t("mobileHint")}</span>
            </label>
            <label className="grid gap-2 text-ql-body font-medium text-foreground">
              {t("password")}
              <Input
                autoComplete="new-password"
                disabled={isSubmitting}
                minLength={8}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={t("passwordPlaceholder")}
                required
                type="password"
                value={password}
              />
            </label>
            <label className="grid gap-2 text-ql-body font-medium text-foreground">
              {t("displayName")}
              <Input
                autoComplete="name"
                disabled={isSubmitting}
                onChange={(event) => setDisplayName(event.target.value)}
                placeholder={t("displayNamePlaceholder")}
                type="text"
                value={displayName}
              />
            </label>
            <Button className="w-full" disabled={isSubmitting} type="submit">
              {isSubmitting ? t("loading") : t("submit")}
            </Button>
          </form>
        </Card>

        <div className="flex items-center justify-between gap-3 text-ql-body font-medium text-secondary">
          <Link href="/login">{t("hasAccount")}</Link>
          <Link href="/">{t("back")}</Link>
        </div>
      </LocaleDir>
    </AuthShell>
  );
}

function readFriendlyRegisterError(
  message: string,
  emailExists: string,
  mobileExists: string
) {
  if (message.includes("Email already exists")) {
    return emailExists;
  }

  if (message.includes("Mobile already exists")) {
    return mobileExists;
  }

  return message;
}
