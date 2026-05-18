import Link from "next/link";

const copy = {
  kicker: "\u062b\u0628\u062a\u200c\u0646\u0627\u0645",
  title: "\u0633\u0627\u062e\u062a \u062d\u0633\u0627\u0628 \u0627\u0648\u0644\u06cc\u0647",
  subtitle: "\u062f\u0631 \u0646\u0633\u062e\u0647 MVP\u060c \u062b\u0628\u062a\u200c\u0646\u0627\u0645 \u0628\u0627 \u0634\u0645\u0627\u0631\u0647 \u0645\u0648\u0628\u0627\u06cc\u0644 \u0634\u0631\u0648\u0639 \u0645\u06cc\u200c\u0634\u0648\u062f.",
  mobile: "\u0634\u0645\u0627\u0631\u0647 \u0645\u0648\u0628\u0627\u06cc\u0644",
  continue: "\u0627\u062f\u0627\u0645\u0647",
  back: "\u0628\u0627\u0632\u06af\u0634\u062a \u0628\u0647 \u062e\u0627\u0646\u0647"
};

export default function RegisterPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-page py-section">
      <div className="flex flex-1 flex-col justify-center gap-section">
        <div className="space-y-2">
          <p className="text-ql-body font-medium text-accent">{copy.kicker}</p>
          <h1 className="font-heading text-ql-title text-foreground">
            {copy.title}
          </h1>
          <p className="text-ql-body text-secondary">{copy.subtitle}</p>
        </div>

        <form className="space-y-4 rounded-card border border-border bg-surface p-card shadow-surface">
          <label className="grid gap-2 text-ql-body font-medium text-foreground">
            {copy.mobile}
            <input
              className="min-h-control rounded-control border border-border bg-surface-soft px-3 text-right text-ql-body text-foreground outline-none focus:border-action"
              inputMode="tel"
              placeholder="09xxxxxxxxx"
              type="tel"
            />
          </label>
          <Link
            className="flex min-h-control items-center justify-center rounded-control bg-action px-card text-ql-body font-semibold text-white"
            href="/role-selection"
          >
            {copy.continue}
          </Link>
        </form>

        <Link className="text-ql-body font-medium text-secondary" href="/">
          {copy.back}
        </Link>
      </div>
    </main>
  );
}
