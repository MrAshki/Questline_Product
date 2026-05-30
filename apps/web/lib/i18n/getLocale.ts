"use client";

import { useEffect, useState } from "react";
import { defaultLocale, LOCALE_STORAGE_KEY, locales, type Locale } from "./config";

// Safe synchronous read -- returns defaultLocale when window is not available (SSR).
export function getLocaleFromStorage(): Locale {
  if (typeof window === "undefined") return defaultLocale;
  const stored = localStorage.getItem(LOCALE_STORAGE_KEY);
  return (locales as readonly string[]).includes(stored ?? "")
    ? (stored as Locale)
    : defaultLocale;
}

// Deterministic fallback used by non-reactive code paths.
export function getLocale(): Locale {
  return defaultLocale;
}

// React hook: initialises to defaultLocale (matches static HTML, no hydration mismatch),
// then reads localStorage after mount and re-renders if locale differs.
// Listens for the "storage" event so LanguageSwitcher changes propagate
// to all active useLocale / useTranslations callers in the same tab.
export function useLocale(): Locale {
  const [locale, setLocale] = useState<Locale>(defaultLocale);

  useEffect(() => {
    setLocale(getLocaleFromStorage());

    function handleStorage() {
      setLocale(getLocaleFromStorage());
    }

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  return locale;
}
