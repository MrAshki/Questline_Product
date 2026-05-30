"use client";

import { LOCALE_STORAGE_KEY, type Locale } from "../../lib/i18n/config";
import { useLocale } from "../../lib/i18n/getLocale";

// Temporary locale switcher for i18n preview testing.
// Writes the chosen locale to localStorage and dispatches a synthetic storage
// event so all active useLocale / useTranslations hooks in the same tab
// re-render immediately (the browser's native storage event does not fire
// in the tab that wrote the value).
export function LanguageSwitcher() {
  const locale = useLocale();

  function handleSwitch() {
    const next: Locale = locale === "fa" ? "en" : "fa";
    localStorage.setItem(LOCALE_STORAGE_KEY, next);
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: LOCALE_STORAGE_KEY,
        newValue: next,
        storageArea: localStorage
      })
    );
  }

  return (
    <button
      aria-label={locale === "fa" ? "Switch to English" : "تغییر به فارسی"}
      className="h-7 rounded-control border border-border/60 bg-surface/90 px-2.5 text-xs font-semibold text-secondary backdrop-blur-sm transition-colors hover:bg-surface hover:text-foreground"
      onClick={handleSwitch}
      type="button"
    >
      {locale === "fa" ? "EN" : "FA"}
    </button>
  );
}
