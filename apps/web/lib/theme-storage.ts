export type QuestlineTheme = "light" | "dark";

const defaultTheme: QuestlineTheme = "light";
const themeStorageKey = "questline.theme";

export function applyTheme(theme: QuestlineTheme) {
  if (typeof document === "undefined") {
    return;
  }

  const root = document.documentElement;

  root.dataset.theme = theme;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
}

export function getStoredTheme(): QuestlineTheme {
  if (typeof localStorage === "undefined") {
    return defaultTheme;
  }

  try {
    const theme = localStorage.getItem(themeStorageKey);

    return theme === "dark" ? "dark" : defaultTheme;
  } catch {
    return defaultTheme;
  }
}

export function saveTheme(theme: QuestlineTheme) {
  applyTheme(theme);

  try {
    localStorage.setItem(themeStorageKey, theme);
  } catch {
    // Theme still applies for this session when storage is unavailable.
  }
}
