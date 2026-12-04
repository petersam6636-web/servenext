export type AppTheme = "light" | "dark";

const themeChangeEvent = "servenext-theme-change";

export function getThemeSnapshot(): AppTheme {
  if (typeof document === "undefined") return "light";
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export function getServerThemeSnapshot(): AppTheme {
  return "light";
}

export function subscribeToTheme(onChange: () => void) {
  if (typeof window === "undefined") return () => {};

  window.addEventListener(themeChangeEvent, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(themeChangeEvent, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function setAppTheme(theme: AppTheme) {
  document.documentElement.dataset.theme = theme;
  window.localStorage.setItem("servenext-theme", theme);
  window.dispatchEvent(new Event(themeChangeEvent));
}
