"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { AuthShell } from "../../components/shells";
import { Button, Card, Input, PageHeader, Toast } from "../../components/ui";
import {
  getCoachVerificationStatus,
  login,
  type AuthSession
} from "../../lib/auth-client";
import { saveAuthSession } from "../../lib/auth-storage";

const copy = {
  kicker: "ورود",
  title: "ورود به QuestLine",
  subtitle: "با ایمیل یا شماره موبایل و رمز عبور وارد حساب شو.",
  identifier: "ایمیل یا شماره موبایل",
  password: "رمز عبور",
  submit: "ورود",
  loading: "در حال ورود...",
  register: "حساب نداری؟ ثبت‌نام",
  back: "بازگشت به خانه",
  errorTitle: "خطا",
  loginError: "ورود انجام نشد.",
  notReadyTitle: "این نقش هنوز آماده نیست",
  notReadyText: "مسیر این نقش در نسخه‌های بعدی QuestLine فعال می‌شود."
};

export default function LoginPage() {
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
      await routeAfterLogin(session, router.replace, setNotReady);
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : copy.loginError);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthShell>
      <div className="flex flex-1 flex-col justify-center gap-section py-4" dir="rtl">
        <PageHeader
          description={copy.subtitle}
          kicker={copy.kicker}
          title={copy.title}
        />

        {error ? (
          <Toast description={error} title={copy.errorTitle} tone="danger" />
        ) : null}
        {notReady ? (
          <Toast description={notReady} title={copy.notReadyTitle} tone="warning" />
        ) : null}

        <Card>
          <form className="space-y-4" onSubmit={handleSubmit}>
            <label className="grid gap-2 text-ql-body font-medium text-foreground">
              {copy.identifier}
              <Input
                autoComplete="username"
                disabled={isSubmitting}
                inputMode="email"
                onChange={(event) => setIdentifier(event.target.value)}
                placeholder="name@example.com یا 09xxxxxxxxx"
                required
                type="text"
                value={identifier}
              />
            </label>
            <label className="grid gap-2 text-ql-body font-medium text-foreground">
              {copy.password}
              <Input
                autoComplete="current-password"
                disabled={isSubmitting}
                minLength={8}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="رمز عبور"
                required
                type="password"
                value={password}
              />
            </label>
            <Button className="w-full" disabled={isSubmitting} type="submit">
              {isSubmitting ? copy.loading : copy.submit}
            </Button>
          </form>
        </Card>

        <div className="flex items-center justify-between gap-3 text-ql-body font-medium text-secondary">
          <Link href="/register">{copy.register}</Link>
          <Link href="/">{copy.back}</Link>
        </div>
      </div>
    </AuthShell>
  );
}

async function routeAfterLogin(
  session: AuthSession,
  navigate: (href: string) => void,
  setNotReady: (message: string) => void
) {
  if (!session.user.role) {
    navigate("/role-selection");
    return;
  }

  if (session.user.role === "COACH") {
    const status = await getCoachVerificationStatus(session.accessToken);

    navigate(
      status.verification.status === "APPROVED"
        ? "/coach/dashboard"
        : "/coach/verification"
    );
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

  setNotReady(copy.notReadyText);
}
