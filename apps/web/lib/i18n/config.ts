// i18n foundation config (Track 2 pilot).
// Default locale is fa; the visible UI stays Persian and unchanged.
export const locales = ["fa", "en"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "fa";

// Text direction per locale. Used by future locale switching; fa stays rtl.
export const localeDir: Record<Locale, "rtl" | "ltr"> = {
  fa: "rtl",
  en: "ltr"
};
