"use client";

import { useLocale } from "./getLocale";
import { messages, type Messages } from "./messages";

// React hook. Returns t(key) bound to a namespace.
// Locale is read from localStorage after mount via useLocale(); the initial
// render always uses defaultLocale (fa) so it matches the static HTML and
// avoids hydration mismatch. Re-renders when locale changes.
export function useTranslations<N extends keyof Messages>(namespace: N) {
  const locale = useLocale();
  const dict = messages[locale][namespace];

  return (key: keyof Messages[N]): string => {
    const value = dict[key] as unknown as string;

    return typeof value === "string" && value.length > 0
      ? value
      : String(key);
  };
}
