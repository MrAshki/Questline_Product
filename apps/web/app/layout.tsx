import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";

const themeScript = `
(() => {
  try {
    var theme = localStorage.getItem("questline.theme");

    if (theme !== "dark") {
      theme = "light";
    }

    var root = document.documentElement;
    root.dataset.theme = theme;
    root.classList.toggle("dark", theme === "dark");
    root.style.colorScheme = theme;
  } catch (_) {}
})();
`;

export const metadata: Metadata = {
  title: "QuestLine",
  description: "QuestLine MVP"
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <body>
        <Script
          dangerouslySetInnerHTML={{ __html: themeScript }}
          id="questline-theme"
          strategy="beforeInteractive"
        />
        <div className="min-h-dvh">{children}</div>
      </body>
    </html>
  );
}
