"use client";

import { type ReactNode } from "react";
import { localeDir } from "../../lib/i18n/config";
import { useLocale } from "../../lib/i18n/getLocale";

export function LocaleDir({
  children,
  className
}: {
  children: ReactNode;
  className?: string;
}) {
  const locale = useLocale();
  const dir = localeDir[locale];

  return (
    <div className={className} dir={dir} style={{ direction: dir, textAlign: "start" }}>
      {children}
    </div>
  );
}
