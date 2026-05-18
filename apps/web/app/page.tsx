import Link from "next/link";
import { PageHeader } from "../components/ui";

const copy = {
  kicker: "\u0051\u0075\u0065\u0073\u0074\u004c\u0069\u006e\u0065\u0020\u004d\u0056\u0050",
  title: "\u0645\u062f\u06cc\u0631\u06cc\u062a \u062a\u0645\u0631\u06cc\u0646\u060c \u0631\u0627\u0628\u0637\u0647 \u0645\u0631\u0628\u06cc \u0648 \u0648\u0631\u0632\u0634\u06a9\u0627\u0631\u060c \u0633\u0627\u062f\u0647 \u0648 \u0642\u0627\u0628\u0644 \u0627\u0639\u062a\u0645\u0627\u062f",
  subtitle: "\u067e\u0627\u06cc\u0647 \u0627\u0648\u0644\u06cc\u0647 \u0627\u067e\u0644\u06cc\u06a9\u06cc\u0634\u0646 \u0628\u0631\u0627\u06cc \u0648\u0631\u0648\u062f\u060c \u062b\u0628\u062a\u200c\u0646\u0627\u0645 \u0648 \u0627\u0646\u062a\u062e\u0627\u0628 \u0646\u0642\u0634 \u0622\u0645\u0627\u062f\u0647 \u0627\u0633\u062a.",
  register: "\u0634\u0631\u0648\u0639 \u062b\u0628\u062a\u200c\u0646\u0627\u0645",
  login: "\u0648\u0631\u0648\u062f"
};

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-page py-section sm:max-w-2xl">
      <section className="flex flex-1 flex-col justify-center gap-section">
        <PageHeader
          description={copy.subtitle}
          kicker={copy.kicker}
          title={copy.title}
        />

        <div className="grid gap-3">
          <Link
            href="/register"
            className="flex min-h-control items-center justify-center rounded-control bg-action px-card text-ql-body font-semibold text-white"
          >
            {copy.register}
          </Link>
          <Link
            href="/login"
            className="flex min-h-control items-center justify-center rounded-control border border-border bg-surface px-card text-ql-body font-semibold text-foreground shadow-surface"
          >
            {copy.login}
          </Link>
        </div>
      </section>
    </main>
  );
}
