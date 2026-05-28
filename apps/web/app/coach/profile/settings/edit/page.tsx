"use client";

import Link from "next/link";
import type { FormEvent, ReactNode } from "react";
import { useEffect, useState } from "react";
import { RequireRole } from "../../../../../components/auth";
import { ProfileAvatar } from "../../../../../components/profile/ProfileAvatar";
import { CoachAppShell } from "../../../../../components/shells";
import {
  Button,
  Card,
  ErrorState,
  Input,
  LoadingSkeleton,
  Textarea,
  Toast
} from "../../../../../components/ui";
import {
  getMyCoachProfile,
  updateMyCoachProfile,
  type OwnCoachProfile,
  type ProfileVisibility,
  type SafeUser,
  type UpdateOwnCoachProfilePayload
} from "../../../../../lib/auth-client";
import { updateStoredUser } from "../../../../../lib/auth-storage";
import {
  applyTheme,
  getStoredTheme,
  saveTheme,
  type QuestlineTheme
} from "../../../../../lib/theme-storage";

type CoachProfileFormState = {
  avatarUrl: string;
  bio: string;
  city: string;
  displayName: string;
  profileVisibility: ProfileVisibility;
  publicName: string;
};

type ThemeOption = {
  description: string;
  label: string;
  value: QuestlineTheme;
};

const emptyForm: CoachProfileFormState = {
  avatarUrl: "",
  bio: "",
  city: "",
  displayName: "",
  profileVisibility: "PRIVATE",
  publicName: ""
};

const themeOptions: ThemeOption[] = [
  {
    description: "پس‌زمینه روشن و خوانا",
    label: "روشن",
    value: "light"
  },
  {
    description: "پس‌زمینه تیره و آرام",
    label: "تاریک",
    value: "dark"
  }
];

export default function CoachProfileEditPage() {
  return (
    <CoachAppShell>
      <RequireRole allowedRoles={["COACH"]}>
        {({ accessToken, user }) => (
          <CoachProfileEditContent accessToken={accessToken} user={user} />
        )}
      </RequireRole>
    </CoachAppShell>
  );
}

function CoachProfileEditContent({
  accessToken,
  user
}: {
  accessToken: string;
  user: SafeUser;
}) {
  const [error, setError] = useState("");
  const [form, setForm] = useState<CoachProfileFormState>(emptyForm);
  const [formError, setFormError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [profile, setProfile] = useState<OwnCoachProfile | null>(null);
  const [success, setSuccess] = useState("");

  async function loadProfile() {
    setIsLoading(true);
    setError("");

    try {
      const nextProfile = await getMyCoachProfile(accessToken);
      setProfile(nextProfile);
      setForm(readFormFromProfile(nextProfile));
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "بارگذاری پروفایل انجام نشد."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
        avatarUrl: updatedProfile.avatarUrl,
        displayName: updatedProfile.displayName
      });
      setSuccess("پروفایل ذخیره شد.");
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
    form.publicName.trim() ||
    form.displayName.trim() ||
    profile?.publicName?.trim() ||
    profile?.displayName?.trim() ||
    "مربی QuestLine";

  return (
    <div className="flex flex-1 flex-col gap-3" dir="rtl">
      <BackIconButton />

      {success ? (
        <Toast description={success} title="ذخیره شد" tone="success" />
      ) : null}
      {formError ? <Toast description={formError} title="خطا" tone="danger" /> : null}

      <ThemeSettingsCard />

      {isLoading ? <EditLoadingState /> : null}

      {!isLoading && error ? (
        <ErrorState
          action={<Button onClick={() => void loadProfile()}>تلاش دوباره</Button>}
          description={error}
          title="خطا در بارگذاری"
        />
      ) : null}

      {!isLoading && !error && profile ? (
        <form className="grid gap-3" onSubmit={(event) => void handleSubmit(event)}>
          <Card className="grid gap-0 divide-y divide-border/70 overflow-hidden rounded-[1.25rem] p-0">
            <div className="flex items-center gap-3 px-4 py-3">
              <ProfileAvatar
                avatarUrl={form.avatarUrl}
                imageAlt="تصویر پروفایل مربی"
                name={previewName}
                size="lg"
              />
              <div className="min-w-0 text-right">
                <p className="truncate font-heading text-ql-body font-bold text-foreground">
                  {previewName}
                </p>
                <p className="mt-1 text-ql-meta text-secondary">
                  پیش‌نمایش پروفایل
                </p>
              </div>
            </div>

            <Field hint="با https:// یا / شروع شود." label="آدرس تصویر">
              <Input
                className="min-h-11 shadow-none"
                dir="ltr"
                maxLength={500}
                placeholder="https://example.com/avatar.jpg"
                value={form.avatarUrl}
                onChange={(event) => updateField("avatarUrl", event.target.value)}
              />
            </Field>

            <Field label="نام نمایشی">
              <Input
                className="min-h-11 shadow-none"
                maxLength={80}
                value={form.displayName}
                onChange={(event) => updateField("displayName", event.target.value)}
              />
            </Field>

            <Field label="نام عمومی">
              <Input
                className="min-h-11 shadow-none"
                maxLength={80}
                value={form.publicName}
                onChange={(event) => updateField("publicName", event.target.value)}
              />
            </Field>

            <Field label="شهر">
              <Input
                className="min-h-11 shadow-none"
                maxLength={80}
                value={form.city}
                onChange={(event) => updateField("city", event.target.value)}
              />
            </Field>

            <Field label="معرفی کوتاه">
              <Textarea
                className="min-h-20 shadow-none"
                maxLength={1000}
                value={form.bio}
                onChange={(event) => updateField("bio", event.target.value)}
              />
            </Field>

            <div className="grid gap-2 px-4 py-3">
              <p className="text-ql-body font-medium text-foreground">
                نمایش پروفایل
              </p>
              <div className="grid grid-cols-2 gap-2">
                <VisibilityButton
                  active={form.profileVisibility === "PUBLIC"}
                  description="اطلاعات غیرحساس دیده می‌شود."
                  label="عمومی"
                  onClick={() => updateVisibility("PUBLIC")}
                />
                <VisibilityButton
                  active={form.profileVisibility === "PRIVATE"}
                  description="نمایش عمومی محدود می‌شود."
                  label="خصوصی"
                  onClick={() => updateVisibility("PRIVATE")}
                />
              </div>
            </div>

            <div className="px-4 py-3">
              <Button className="w-full" disabled={isSaving} type="submit">
                {isSaving ? "در حال ذخیره..." : "ذخیره پروفایل"}
              </Button>
            </div>
          </Card>
        </form>
      ) : null}
    </div>
  );
}

function ThemeSettingsCard() {
  const [theme, setTheme] = useState<QuestlineTheme | null>(null);

  useEffect(() => {
    const storedTheme = getStoredTheme();

    applyTheme(storedTheme);
    setTheme(storedTheme);
  }, []);

  function selectTheme(nextTheme: QuestlineTheme) {
    setTheme(nextTheme);
    saveTheme(nextTheme);
  }

  return (
    <Card className="grid gap-3 overflow-hidden rounded-[1.25rem] p-4">
      <div className="grid gap-1">
        <p className="text-ql-body font-bold text-foreground">ظاهر برنامه</p>
        <p className="text-ql-meta text-secondary">
          تم اپلیکیشن را انتخاب کنید.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {themeOptions.map((option) => (
          <ThemeOptionButton
            active={theme === option.value}
            key={option.value}
            option={option}
            onClick={() => selectTheme(option.value)}
          />
        ))}
      </div>
    </Card>
  );
}

function ThemeOptionButton({
  active,
  onClick,
  option
}: {
  active: boolean;
  onClick: () => void;
  option: ThemeOption;
}) {
  return (
    <button
      aria-pressed={active}
      className="ql-select-card min-h-[4.25rem] rounded-[1rem] border border-border bg-surface-soft p-3 text-right transition-colors hover:border-action/45 hover:bg-action/5 data-[active=true]:border-action data-[active=true]:bg-action/10"
      data-active={active}
      type="button"
      onClick={onClick}
    >
      <span className="block text-ql-body font-bold text-foreground">
        {option.label}
      </span>
      <span className="mt-1 block text-ql-meta leading-5 text-secondary">
        {option.description}
      </span>
    </button>
  );
}

function BackIconButton() {
  return (
    <Link
      aria-label="بازگشت به تنظیمات"
      className="grid size-11 place-items-center rounded-[1.15rem] border border-border bg-surface text-secondary transition-colors hover:text-foreground"
      href="/coach/profile/settings"
      title="بازگشت به تنظیمات"
    >
      <ArrowRightIcon />
      <span className="sr-only">بازگشت به تنظیمات</span>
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
    <label className="grid gap-2 px-4 py-3">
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
      className="ql-select-card min-h-[4.6rem] rounded-[1rem] border border-border bg-surface-soft p-3 text-right transition-colors hover:border-action/45 hover:bg-action/5 data-[active=true]:border-action data-[active=true]:bg-action/5"
      data-active={active}
      type="button"
      onClick={onClick}
    >
      <span className="block text-ql-body font-bold text-foreground">{label}</span>
      <span className="mt-1 block text-ql-meta leading-5 text-secondary">
        {description}
      </span>
    </button>
  );
}

function ArrowRightIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-4"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        d="M5 12h14M13 6l6 6-6 6"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.9"
      />
    </svg>
  );
}

function EditLoadingState() {
  return (
    <div className="grid gap-3">
      <LoadingSkeleton className="h-11 w-11" />
      <LoadingSkeleton className="h-96 w-full" />
    </div>
  );
}

function readFormFromProfile(profile: OwnCoachProfile): CoachProfileFormState {
  return {
    avatarUrl: profile.avatarUrl ?? "",
    bio: profile.bio ?? "",
    city: profile.city ?? "",
    displayName: profile.displayName ?? "",
    profileVisibility: profile.profileVisibility,
    publicName: profile.publicName ?? ""
  };
}

function buildPayload(
  form: CoachProfileFormState
): UpdateOwnCoachProfilePayload {
  return {
    avatarUrl: normalizeNullableText(form.avatarUrl),
    bio: normalizeNullableText(form.bio),
    city: normalizeNullableText(form.city),
    displayName: normalizeNullableText(form.displayName),
    profileVisibility: form.profileVisibility,
    publicName: normalizeNullableText(form.publicName)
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
