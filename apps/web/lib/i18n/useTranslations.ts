"use client";

import { getLocale } from "./getLocale";
import { messages, type Messages } from "./messages";

// Returns a t(key) bound to a namespace, e.g. useTranslations("login").
// Missing or empty values fall back to the key so a typo degrades gracefully
// instead of throwing. In phase 1 the locale is always fa, so fa values render.
export function useTranslations<N extends keyof Messages>(namespace: N) {
  const locale = getLocale();
  const dict = messages[locale][namespace];

  return (key: keyof Messages[N]): string => {
    const value = dict[key] as unknown as string;

    return typeof value === "string" && value.length > 0
      ? value
      : String(key);
  };
}
