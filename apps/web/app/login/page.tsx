import Link from "next/link";
import { Button, Input, PageHeader } from "../../components/ui";

const copy = {
  kicker: "\u0648\u0631\u0648\u062f",
  title: "\u0648\u0631\u0648\u062f \u0628\u0647 QuestLine",
  subtitle: "\u0641\u0639\u0644\u0627 \u0641\u0642\u0637 \u0646\u0645\u0627\u06cc \u067e\u0627\u06cc\u0647 \u0635\u0641\u062d\u0647 \u0648\u0631\u0648\u062f \u0646\u0645\u0627\u06cc\u0634 \u062f\u0627\u062f\u0647 \u0645\u06cc\u200c\u0634\u0648\u062f.",
  mobile: "\u0634\u0645\u0627\u0631\u0647 \u0645\u0648\u0628\u0627\u06cc\u0644",
  continue: "\u0627\u062f\u0627\u0645\u0647",
  back: "\u0628\u0627\u0632\u06af\u0634\u062a \u0628\u0647 \u062e\u0627\u0646\u0647"
};

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-page py-section">
      <div className="flex flex-1 flex-col justify-center gap-section">
        <PageHeader
          description={copy.subtitle}
          kicker={copy.kicker}
          title={copy.title}
        />

        <form className="space-y-4 rounded-card border border-border bg-surface p-card shadow-surface">
          <label className="grid gap-2 text-ql-body font-medium text-foreground">
            {copy.mobile}
            <Input inputMode="tel" placeholder="09xxxxxxxxx" type="tel" />
          </label>
          <Button className="w-full">{copy.continue}</Button>
        </form>

        <Link className="text-ql-body font-medium text-secondary" href="/">
          {copy.back}
        </Link>
      </div>
    </main>
  );
}
