import { defaultLocale, type Locale } from "./config";

// Phase 1 (pilot): locale resolves deterministically to the default (fa).
//
// localStorage-based switching (key "questline.locale") is intentionally
// deferred to a later task. Resolving to the default here keeps the server
// and client render identical (no hydration mismatch) and the visible UI
// unchanged. When switching is added, read localStorage with a fa fallback.
export function getLocale(): Locale {
  return defaultLocale;
}
