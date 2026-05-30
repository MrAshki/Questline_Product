// i18n foundation config.
// Default locale is fa; the visible UI stays Persian and unchanged.
export const LOCALE_STORAGE_KEY = "questline.locale";

export const locales = ["fa", "en"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "fa";

// Text direction per locale. Used by future locale switching; fa stays rtl.
export const localeDir: Record<Locale, "rtl" | "ltr"> = {
  fa: "rtl",
  en: "ltr"
};
