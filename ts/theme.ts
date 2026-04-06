export type ThemeMode = "light" | "dark";

export const THEME_STORAGE_KEY = "wgp_theme_v1";

export function resolveTheme(savedTheme: string | null, prefersDark: boolean): ThemeMode {
  if (savedTheme === "dark" || savedTheme === "light") {
    return savedTheme;
  }

  return prefersDark ? "dark" : "light";
}

export function nextTheme(current: ThemeMode): ThemeMode {
  return current === "dark" ? "light" : "dark";
}
