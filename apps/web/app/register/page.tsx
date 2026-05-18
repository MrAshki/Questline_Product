"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { AuthShell } from "../../components/shells";
import { Button, Card, Input, PageHeader, Toast } from "../../components/ui";
import { register } from "../../lib/auth-client";
import { clearAuthSession } from "../../lib/auth-storage";

const copy = {
  kicker: "ثبت‌نام",
  title: "ساخت حساب اولیه",
  subtitle: "ایمیل برای ورود لازم است. شماره موبایل هم برای هویت حساب و تاییدهای بعدی نگه داشته می‌شود.",
  email: "ایمیل",
  mobile: "شماره موبایل",
  mobileHint: "فعلا برای هویت حساب و تاییدهای آینده ثبت می‌شود.",
  password: "رمز عبور",
  displayName: "نام نمایشی اختیاری",
  submit: "ساخت حساب",
  loading: "در حال ثبت‌نام...",
  successTitle: "حساب ساخته شد",
  successText: "برای ادامه وارد حساب شو.",
  hasAccount: "حساب داری؟ ورود",
  back: "بازگشت به خانه",
  errorTitle: "خطا",
  registerError: "ثبت‌نام انجام نشد."
};

export default function RegisterPage() {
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
          ? readFriendlyRegisterError(registerError.message)
          : copy.registerError
      );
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

        {isSuccess ? (
          <Toast
            description={copy.successText}
            title={copy.successTitle}
            tone="success"
          />
        ) : null}

        {error ? (
          <Toast description={error} title={copy.errorTitle} tone="danger" />
        ) : null}

        <Card>
          <form className="space-y-4" onSubmit={handleSubmit}>
            <label className="grid gap-2 text-ql-body font-medium text-foreground">
              {copy.email}
              <Input
                autoComplete="email"
                disabled={isSubmitting}
                inputMode="email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@example.com"
                required
                type="email"
                value={email}
              />
            </label>
            <label className="grid gap-2 text-ql-body font-medium text-foreground">
              {copy.mobile}
              <Input
                autoComplete="tel"
                disabled={isSubmitting}
                inputMode="tel"
                onChange={(event) => setMobile(event.target.value)}
                placeholder="09xxxxxxxxx"
                required
                type="tel"
                value={mobile}
              />
              <span className="text-ql-meta text-muted">{copy.mobileHint}</span>
            </label>
            <label className="grid gap-2 text-ql-body font-medium text-foreground">
              {copy.password}
              <Input
                autoComplete="new-password"
                disabled={isSubmitting}
                minLength={8}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="حداقل ۸ کاراکتر"
                required
                type="password"
                value={password}
              />
            </label>
            <label className="grid gap-2 text-ql-body font-medium text-foreground">
              {copy.displayName}
              <Input
                autoComplete="name"
                disabled={isSubmitting}
                onChange={(event) => setDisplayName(event.target.value)}
                placeholder="نامی که نمایش داده می‌شود"
                type="text"
                value={displayName}
              />
            </label>
            <Button className="w-full" disabled={isSubmitting} type="submit">
              {isSubmitting ? copy.loading : copy.submit}
            </Button>
          </form>
        </Card>

        <div className="flex items-center justify-between gap-3 text-ql-body font-medium text-secondary">
          <Link href="/login">{copy.hasAccount}</Link>
          <Link href="/">{copy.back}</Link>
        </div>
      </div>
    </AuthShell>
  );
}

function readFriendlyRegisterError(message: string) {
  if (message.includes("Email already exists")) {
    return "این ایمیل قبلا ثبت شده است.";
  }

  if (message.includes("Mobile already exists")) {
    return "این شماره موبایل قبلا ثبت شده است.";
  }

  return message;
}
