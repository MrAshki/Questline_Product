import Link from "next/link";

const copy = {
  kicker: "\u0627\u0646\u062a\u062e\u0627\u0628 \u0646\u0642\u0634",
  title: "\u0646\u0642\u0634 \u062e\u0648\u062f\u062a \u0631\u0627 \u0627\u0646\u062a\u062e\u0627\u0628 \u06a9\u0646",
  subtitle: "\u0645\u0633\u06cc\u0631 \u0628\u0639\u062f\u06cc \u0628\u0639\u062f \u0627\u0632 \u0627\u0646\u062a\u062e\u0627\u0628 \u0646\u0642\u0634 \u0645\u0634\u062e\u0635 \u0645\u06cc\u200c\u0634\u0648\u062f.",
  back: "\u0628\u0627\u0632\u06af\u0634\u062a \u0628\u0647 \u062e\u0627\u0646\u0647"
};

const roles = [
  {
    title: "\u0645\u0631\u0628\u06cc",
    description: "\u0628\u0631\u0627\u06cc \u0645\u062f\u06cc\u0631\u06cc\u062a \u0648\u0631\u0632\u0634\u06a9\u0627\u0631\u0627\u0646\u060c \u062c\u0644\u0633\u0627\u062a \u0648 \u062d\u0636\u0648\u0631 \u0648 \u063a\u06cc\u0627\u0628."
  },
  {
    title: "\u0648\u0631\u0632\u0634\u06a9\u0627\u0631",
    description: "\u0628\u0631\u0627\u06cc \u062f\u06cc\u062f\u0646 \u062c\u0644\u0633\u0627\u062a\u060c \u067e\u0631\u062f\u0627\u062e\u062a\u200c\u0647\u0627 \u0648 \u067e\u06cc\u0627\u0645\u200c\u0647\u0627\u06cc \u0645\u0631\u0628\u06cc."
  }
];

export default function RoleSelectionPage() {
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

        <div className="grid gap-3">
          {roles.map((role) => (
            <button
              className="min-h-24 rounded-lg border border-slate-200 bg-white p-4 text-right"
              key={role.title}
              type="button"
            >
              <span className="block text-base font-bold text-slate-950">
                {role.title}
              </span>
              <span className="mt-2 block text-sm leading-6 text-slate-600">
                {role.description}
              </span>
            </button>
          ))}
        </div>

        <Link className="text-sm font-medium text-slate-600" href="/">
          {copy.back}
        </Link>
      </div>
    </main>
  );
}
