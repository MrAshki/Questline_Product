import type { Locale } from "./config";
import en from "../../locales/en.json";
import fa from "../../locales/fa.json";

// The fa catalog is the source of truth for the message shape.
export type Messages = typeof fa;

export const messages: Record<Locale, Messages> = {
  fa,
  en
};
