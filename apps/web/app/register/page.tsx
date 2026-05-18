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
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 py-6">
      <div className="flex flex-1 flex-col justify-center gap-6">
        <div className="space-y-2">
          <p className="text-sm font-medium text-teal-600">{copy.kicker}</p>
          <h1 className="text-2xl font-bold leading-9 text-slate-950">
            {copy.title}
          </h1>
          <p className="text-sm leading-7 text-slate-600">{copy.subtitle}</p>
        </div>

        <form className="space-y-4 rounded-lg border border-slate-200 bg-white p-4">
          <label className="grid gap-2 text-sm font-medium text-slate-800">
            {copy.mobile}
            <input
              className="min-h-11 rounded-lg border border-slate-200 bg-slate-50 px-3 text-right text-sm outline-none focus:border-blue-600"
              inputMode="tel"
              placeholder="09xxxxxxxxx"
              type="tel"
            />
          </label>
          <Link
            className="flex min-h-11 items-center justify-center rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white"
            href="/role-selection"
          >
            {copy.continue}
          </Link>
        </form>

        <Link className="text-sm font-medium text-slate-600" href="/">
          {copy.back}
        </Link>
      </div>
    </main>
  );
}
