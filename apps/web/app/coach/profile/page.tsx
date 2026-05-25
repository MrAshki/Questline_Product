"use client";

import Link from "next/link";
import type { FormEvent, ReactNode } from "react";
import { useEffect, useState } from "react";
import { RequireRole } from "../../../components/auth";
import { ProfileAvatar } from "../../../components/profile/ProfileAvatar";
import { CoachAppShell } from "../../../components/shells";
import {
  Badge,
  Button,
  Card,
  ErrorState,
  Input,
  LoadingSkeleton,
  PageHeader,
  Textarea,
  Toast
} from "../../../components/ui";
import {
  getMyCoachProfile,
  updateMyCoachProfile,
  type OwnCoachProfile,
  type ProfileVisibility,
  type SafeUser,
  type UpdateOwnCoachProfilePayload
} from "../../../lib/auth-client";
import { updateStoredUser } from "../../../lib/auth-storage";

type CoachProfileFormState = {
  displayName: string;
  publicName: string;
  bio: string;
  city: string;
  avatarUrl: string;
  profileVisibility: ProfileVisibility;
};

const emptyForm: CoachProfileFormState = {
  displayName: "",
  publicName: "",
  bio: "",
  city: "",
  avatarUrl: "",
  profileVisibility: "PRIVATE"
};

export default function CoachProfilePage() {
  return (
    <CoachAppShell title="پروفایل مربی">
      <RequireRole allowedRoles={["COACH"]}>
        {({ accessToken, user }) => (
          <CoachProfileContent accessToken={accessToken} user={user} />
        )}
      </RequireRole>
    </CoachAppShell>
  );
}

function CoachProfileContent({
  accessToken,
  user
}: {
  accessToken: string;
  user: SafeUser;
}) {
  const [profile, setProfile] = useState<OwnCoachProfile | null>(null);
  const [form, setForm] = useState<CoachProfileFormState>(emptyForm);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadProfile() {
      setIsLoading(true);
      setError("");

      try {
        const nextProfile = await getMyCoachProfile(accessToken);

        if (!isMounted) {
          return;
        }

        setProfile(nextProfile);
        setForm(readFormFromProfile(nextProfile));
      } catch (loadError) {
        if (!isMounted) {
          return;
        }

        setError(
          loadError instanceof Error
            ? loadError.message
            : "بارگذاری پروفایل انجام نشد."
        );
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void loadProfile();

    return () => {
      isMounted = false;
    };
  }, [accessToken]);

  function updateField(field: keyof CoachProfileFormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setFormError("");
    setSuccess("");
  }

  function updateVisibility(profileVisibility: ProfileVisibility) {
    setForm((current) => ({ ...current, profileVisibility }));
    setFormError("");
    setSuccess("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const validationError = validateForm(form);

    if (validationError) {
      setFormError(validationError);
      setSuccess("");
      return;
    }

    setIsSaving(true);
    setFormError("");
    setSuccess("");

    try {
      const updatedProfile = await updateMyCoachProfile(
        accessToken,
        buildPayload(form)
      );

      setProfile(updatedProfile);
      setForm(readFormFromProfile(updatedProfile));
      updateStoredUser({
        ...user,
        displayName: updatedProfile.displayName,
        avatarUrl: updatedProfile.avatarUrl
      });
      setSuccess("پروفایل مربی به‌روزرسانی شد.");
    } catch (saveError) {
      setFormError(
        saveError instanceof Error
          ? saveError.message
          : "ذخیره پروفایل انجام نشد."
      );
    } finally {
      setIsSaving(false);
    }
  }

  const previewName =
    form.publicName.trim() || form.displayName.trim() || profile?.publicName || "مربی";

  return (
    <div className="flex flex-1 flex-col gap-4" dir="rtl">
      <PageHeader
        action={
          <Link
            className="inline-flex min-h-10 items-center rounded-control border border-border bg-surface px-3 text-ql-meta font-semibold text-secondary shadow-soft"
            href="/coach/operations"
          >
            داشبورد
          </Link>
        }
        description="اطلاعات عمومی و تصویر پروفایل خود را مدیریت کن."
        title="پروفایل مربی"
      />

      {success ? (
        <Toast description={success} title="ذخیره شد" tone="success" />
      ) : null}
      {formError ? (
        <Toast description={formError} title="خطا" tone="danger" />
      ) : null}

      {isLoading ? <ProfileLoadingState /> : null}

      {!isLoading && error ? (
        <ErrorState
          action={
            <Button onClick={() => window.location.reload()}>تلاش دوباره</Button>
          }
          description={error}
          title="خطا در بارگذاری"
        />
      ) : null}

      {!isLoading && !error && profile ? (
        <>
          <ProfileHub profile={profile} previewName={previewName} />

          <form className="grid gap-4" onSubmit={(event) => void handleSubmit(event)}>
            <Card className="p-4">
              <div className="flex items-center gap-4">
                <ProfileAvatar
                  avatarUrl={form.avatarUrl}
                  imageAlt="تصویر پروفایل مربی"
                  name={previewName}
                  size="lg"
                />
                <div className="min-w-0 text-right">
                  <p className="truncate font-heading text-ql-card-title text-foreground">
                    {previewName}
                  </p>
                  <p className="mt-1 text-ql-body text-secondary">
                    پیش‌نمایش تصویر پروفایل
                  </p>
                </div>
              </div>

              <Field
                hint="آدرس تصویر می‌تواند https://... یا مسیر داخلی /... باشد."
                label="آدرس تصویر"
              >
                <Input
                  dir="ltr"
                  maxLength={500}
                  placeholder="https://example.com/avatar.jpg"
                  value={form.avatarUrl}
                  onChange={(event) => updateField("avatarUrl", event.target.value)}
                />
              </Field>
            </Card>

            <Card className="grid gap-4 p-4">
              <div className="grid gap-3">
                <Field label="نام نمایشی">
                  <Input
                    maxLength={80}
                    value={form.displayName}
                    onChange={(event) =>
                      updateField("displayName", event.target.value)
                    }
                  />
                </Field>
                <Field label="نام عمومی">
                  <Input
                    maxLength={80}
                    value={form.publicName}
                    onChange={(event) =>
                      updateField("publicName", event.target.value)
                    }
                  />
                </Field>
                <Field label="شهر">
                  <Input
                    maxLength={80}
                    value={form.city}
                    onChange={(event) => updateField("city", event.target.value)}
                  />
                </Field>
                <Field label="معرفی کوتاه">
                  <Textarea
                    maxLength={1000}
                    value={form.bio}
                    onChange={(event) => updateField("bio", event.target.value)}
                  />
                </Field>
              </div>

              <div className="grid gap-2">
                <p className="text-ql-body font-medium text-foreground">
                  وضعیت نمایش پروفایل
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <VisibilityButton
                    active={form.profileVisibility === "PUBLIC"}
                    description="عمومی: اطلاعات غیرحساس پروفایل دیده می‌شود."
                    label="عمومی"
                    onClick={() => updateVisibility("PUBLIC")}
                  />
                  <VisibilityButton
                    active={form.profileVisibility === "PRIVATE"}
                    description="خصوصی: فقط پیش‌نمایش محدود دیده می‌شود."
                    label="خصوصی"
                    onClick={() => updateVisibility("PRIVATE")}
                  />
                </div>
              </div>

              <Button className="w-full" disabled={isSaving} type="submit">
                {isSaving ? "در حال ذخیره..." : "ذخیره پروفایل"}
              </Button>
            </Card>
          </form>
        </>
      ) : null}
    </div>
  );
}

function ProfileHub({
  previewName,
  profile
}: {
  previewName: string;
  profile: OwnCoachProfile;
}) {
  return (
    <Card className="grid gap-4 p-4">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <ProfileAvatar
            avatarUrl={profile.avatarUrl}
            imageAlt="تصویر پروفایل مربی"
            name={previewName}
          />
          <div className="min-w-0 text-right">
            <p className="truncate font-heading text-ql-card-title text-foreground">
              {previewName}
            </p>
            <p className="mt-1 truncate text-ql-body text-secondary">
              {profile.city || "شهر ثبت نشده"}
            </p>
          </div>
        </div>
        <Badge tone={profile.profileVisibility === "PUBLIC" ? "success" : "neutral"}>
          {profile.profileVisibility === "PUBLIC" ? "عمومی" : "خصوصی"}
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <HubLink href="/coach/dashboard" label="امروز" />
        <HubLink href="/coach/operations" label="داشبورد مربی" />
      </div>
    </Card>
  );
}

function HubLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      className="inline-flex min-h-11 items-center justify-center rounded-control border border-border bg-surface-soft px-3 text-ql-meta font-semibold text-secondary transition-colors hover:border-action hover:text-foreground"
      href={href}
    >
      {label}
    </Link>
  );
}

function Field({
  children,
  hint,
  label
}: {
  children: ReactNode;
  hint?: string;
  label: string;
}) {
  return (
    <label className="mt-4 grid gap-2">
      <span className="text-ql-body font-medium text-foreground">{label}</span>
      {children}
      {hint ? <span className="text-ql-meta text-secondary">{hint}</span> : null}
    </label>
  );
}

function VisibilityButton({
  active,
  description,
  label,
  onClick
}: {
  active: boolean;
  description: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      className="min-h-[5.75rem] rounded-card border border-border bg-surface-soft p-3 text-right transition-colors data-[active=true]:border-action data-[active=true]:bg-action/5"
      data-active={active}
      type="button"
      onClick={onClick}
    >
      <span className="block text-ql-card-title text-foreground">{label}</span>
      <span className="mt-1 block text-ql-meta leading-5 text-secondary">
        {description}
      </span>
    </button>
  );
}

function ProfileLoadingState() {
  return (
    <div className="grid gap-4">
      <LoadingSkeleton className="h-40 w-full" />
      <LoadingSkeleton className="h-80 w-full" />
    </div>
  );
}

function readFormFromProfile(profile: OwnCoachProfile): CoachProfileFormState {
  return {
    displayName: profile.displayName ?? "",
    publicName: profile.publicName ?? "",
    bio: profile.bio ?? "",
    city: profile.city ?? "",
    avatarUrl: profile.avatarUrl ?? "",
    profileVisibility: profile.profileVisibility
  };
}

function buildPayload(
  form: CoachProfileFormState
): UpdateOwnCoachProfilePayload {
  return {
    displayName: normalizeNullableText(form.displayName),
    publicName: normalizeNullableText(form.publicName),
    bio: normalizeNullableText(form.bio),
    city: normalizeNullableText(form.city),
    avatarUrl: normalizeNullableText(form.avatarUrl),
    profileVisibility: form.profileVisibility
  };
}

function normalizeNullableText(value: string) {
  const trimmed = value.trim();

  return trimmed || null;
}

function validateForm(form: CoachProfileFormState) {
  if (form.displayName.length > 80) {
    return "نام نمایشی باید حداکثر ۸۰ کاراکتر باشد.";
  }

  if (form.publicName.length > 80) {
    return "نام عمومی باید حداکثر ۸۰ کاراکتر باشد.";
  }

  if (form.city.length > 80) {
    return "شهر باید حداکثر ۸۰ کاراکتر باشد.";
  }

  if (form.bio.length > 1000) {
    return "معرفی کوتاه باید حداکثر ۱۰۰۰ کاراکتر باشد.";
  }

  const avatarUrl = form.avatarUrl.trim();

  if (avatarUrl.length > 500) {
    return "آدرس تصویر باید حداکثر ۵۰۰ کاراکتر باشد.";
  }

  if (
    avatarUrl &&
    !avatarUrl.startsWith("https://") &&
    !/^\/(?!\/)/.test(avatarUrl)
  ) {
    return "آدرس تصویر باید با https:// یا / شروع شود.";
  }

  return "";
}
