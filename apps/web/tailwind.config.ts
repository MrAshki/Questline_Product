import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--ql-color-background)",
        shell: "var(--ql-color-shell)",
        surface: "var(--ql-color-surface)",
        "surface-soft": "var(--ql-color-surface-soft)",
        elevated: "var(--ql-color-elevated)",
        priority: "var(--ql-color-priority)",
        "priority-soft": "var(--ql-color-priority-soft)",
        border: "var(--ql-color-border)",
        foreground: "var(--ql-color-text-primary)",
        secondary: "var(--ql-color-text-secondary)",
        muted: "var(--ql-color-text-muted)",
        accent: "var(--ql-color-accent-teal)",
        action: "var(--ql-color-action-blue)",
        success: "var(--ql-color-success)",
        warning: "var(--ql-color-warning)",
        danger: "var(--ql-color-error)"
      },
      spacing: {
        page: "var(--ql-space-page)",
        card: "var(--ql-space-card)",
        section: "var(--ql-space-section)",
        control: "var(--ql-size-control)"
      },
      borderRadius: {
        card: "var(--ql-radius-card)",
        control: "var(--ql-radius-control)",
        badge: "var(--ql-radius-badge)"
      },
      fontFamily: {
        sans: [
          "var(--ql-font-body)",
          "ui-sans-serif",
          "system-ui",
          "sans-serif"
        ],
        heading: ["var(--ql-font-heading)", "var(--ql-font-body)"],
        latin: ["var(--ql-font-latin)", "var(--ql-font-body)"]
      },
      fontSize: {
        "ql-title": ["1.375rem", { lineHeight: "2rem", fontWeight: "700" }],
        "ql-card-title": ["1rem", { lineHeight: "1.625rem", fontWeight: "700" }],
        "ql-body": ["0.875rem", { lineHeight: "1.75rem" }],
        "ql-meta": ["0.75rem", { lineHeight: "1.25rem" }],
        "ql-badge": ["0.75rem", { lineHeight: "1rem", fontWeight: "600" }]
      },
      screens: {
        xs: "375px"
      },
      boxShadow: {
        surface: "var(--ql-shadow-surface)",
        soft: "var(--ql-shadow-soft)",
        nav: "var(--ql-shadow-nav)"
      }
    }
  },
  plugins: []
};

export default config;
