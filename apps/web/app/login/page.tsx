"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { BrandLogo } from "../../components/brand/BrandLogo";
import { AuthShell } from "../../components/shells";
import { Button, Input, Toast } from "../../components/ui";
import { login, type AuthSession } from "../../lib/auth-client";
import { saveAuthSession } from "../../lib/auth-storage";
import { LocaleDir } from "../../components/i18n/LocaleDir";
import { useTranslations } from "../../lib/i18n/useTranslations";

export default function LoginPage() {
  const t = useTranslations("login");
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notReady, setNotReady] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotReady("");
    setIsSubmitting(true);

    try {
      const session = await login({
        identifier: identifier.trim(),
        password
      });

      saveAuthSession(session);
      routeAfterLogin(session, router.replace, setNotReady, t("notReadyText"));
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : t("loginError"));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell>
      <LocaleDir className="flex min-h-dvh flex-col bg-priority">
        <section className="relative isolate flex min-h-[45dvh] flex-col items-center overflow-hidden px-6 pb-16 pt-8 text-center text-white">
          <div className="absolute inset-0 -z-20 bg-[linear-gradient(180deg,#061120_0%,#0a1b30_58%,#061120_100%)]" />
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_50%_12%,rgba(16,169,154,0.35),transparent_27%),radial-gradient(circle_at_50%_82%,rgba(255,255,255,0.16),transparent_38%)]" />
          <div className="absolute inset-x-0 bottom-0 -z-10 h-44 bg-[linear-gradient(180deg,transparent_0%,rgba(5,16,30,0.24)_22%,rgba(4,12,24,0.94)_100%)]" />
          <div className="absolute bottom-8 left-7 h-28 w-14 rounded-t-full bg-slate-950/50 blur-[1px]" />
          <div className="absolute bottom-9 right-8 h-24 w-16 rounded-t-full bg-slate-950/45 blur-[1px]" />
          <div className="absolute bottom-16 left-10 h-16 w-40 rounded-full border border-white/10 bg-white/5 blur-md" />
          <div className="absolute bottom-12 right-6 h-20 w-36 rounded-full border border-white/10 bg-white/5 blur-md" />

          <BrandLogo
            className="mt-2"
            size="hero"
            tone="light"
            variant="full"
          />

          <div className="mx-auto mt-3 max-w-xs space-y-2">
            <p className="text-ql-card-title font-semibold text-white">
              {t("brandSubtitle")}
            </p>
            <p className="text-ql-body leading-7 text-white/72">
              {t("brandNote")}
            </p>
          </div>
        </section>

        <section className="relative z-10 -mt-9 flex flex-1 flex-col rounded-t-[2rem] bg-background px-5 pb-6 pt-7 shadow-[0_-18px_50px_rgba(7,20,38,0.26)]">
          <div className="mx-auto w-full max-w-[420px]">
            <div className="mb-5 text-center">
              <h1 className="font-heading text-ql-title text-foreground">
                {t("title")}
              </h1>
              <p className="mt-2 text-ql-body text-secondary">{t("subtitle")}</p>
            </div>

            <div className="mb-4 grid gap-2">
              {error ? (
                <Toast description={error} title={t("errorTitle")} tone="danger" />
              ) : null}
              {notReady ? (
                <Toast description={notReady} title={t("notReadyTitle")} tone="warning" />
              ) : null}
            </div>

            <form className="space-y-3" onSubmit={handleSubmit}>
              <label className="relative block text-ql-body font-medium text-foreground">
                <span className="sr-only">{t("identifier")}</span>
                <Input
                  autoComplete="username"
                  className="bg-white py-3 pl-4 pr-11"
                  disabled={isSubmitting}
                  inputMode="email"
                  onChange={(event) => setIdentifier(event.target.value)}
                  placeholder={t("emailPlaceholder")}
                  required
                  type="text"
                  value={identifier}
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-lg text-muted">
                  ◱
                </span>
              </label>
              <label className="relative block text-ql-body font-medium text-foreground">
                <span className="sr-only">{t("password")}</span>
                <Input
                  autoComplete="current-password"
                  className="bg-white py-3 pl-4 pr-11"
                  disabled={isSubmitting}
                  minLength={8}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={t("passwordPlaceholder")}
                  required
                  type="password"
                  value={password}
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-lg text-muted">
                  ◌
                </span>
              </label>
              <div className="flex items-center justify-between gap-3 py-1 text-ql-meta">
                <span className="text-secondary">{t("rememberMe")}</span>
                <span className="relative h-7 w-12 rounded-full bg-action shadow-soft">
                  <span className="absolute left-1 top-1 size-5 rounded-full bg-white" />
                </span>
              </div>
              <Button className="mt-1 w-full" disabled={isSubmitting} type="submit">
                {isSubmitting ? t("loading") : t("submit")}
              </Button>
            </form>

            <div className="mt-5 flex items-center justify-between gap-3 text-ql-meta font-semibold">
              <Link className="text-action" href="/register">
                {t("registerPrefix")} {t("register")}
              </Link>
              <Link className="text-secondary" href="/">
                {t("back")}
              </Link>
            </div>
          </div>
        </section>
      </LocaleDir>
    </AuthShell>
  );
}

function routeAfterLogin(
  session: AuthSession,
  navigate: (href: string) => void,
  setNotReady: (message: string) => void,
  notReadyMessage: string
) {
  if (!session.user.role) {
    navigate("/role-selection");
    return;
  }

  if (session.user.role === "COACH") {
    navigate("/coach/dashboard");
    return;
  }

  if (session.user.role === "ATHLETE") {
    navigate("/athlete/dashboard");
    return;
  }

  if (session.user.role === "SUPER_ADMIN" || session.user.role === "MODERATOR") {
    navigate("/admin/coach-verifications");
    return;
  }

  setNotReady(notReadyMessage);
}
