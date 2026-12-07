import { PALETTE } from "@/lib/palette";

export type Theme = "light" | "dark";

/** The browser's theme-color for each theme: the page background. */
export const THEME_COLORS: Record<Theme, string> = {
  light: PALETTE.light.bg,
  dark: PALETTE.dark.bg,
};

const KEY = "theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";

// Inlined into <head> so a saved choice applies before the first paint.
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

const isTheme = (value: unknown): value is Theme =>
  value === "light" || value === "dark";

const deviceTheme = (): Theme =>
  window.matchMedia(DARK_QUERY).matches ? "dark" : "light";

const chosenTheme = (): Theme | undefined => {
  const theme = document.documentElement.dataset.theme;
  return isTheme(theme) ? theme : undefined;
};

export const getTheme = (): Theme => chosenTheme() ?? deviceTheme();

// Browser chrome follows the page: a chosen theme overrides both
// media-specific theme-color tags; without one, each tag keeps its own.
export function syncThemeColor() {
  const chosen = chosenTheme();
  for (const meta of document.querySelectorAll<HTMLMetaElement>(
    'meta[name="theme-color"]'
  )) {
    meta.content =
      THEME_COLORS[chosen ?? (meta.media.includes("dark") ? "dark" : "light")];
  }
}

const listeners = new Set<() => void>();

const apply = (chosen: Theme | undefined) => {
  if (chosen) document.documentElement.dataset.theme = chosen;
  else delete document.documentElement.dataset.theme;
  syncThemeColor();
  for (const listener of listeners) listener();
};

export function setTheme(theme: Theme) {
  // Picking the device's own theme drops the saved choice, so the page
  // follows the device again.
  const chosen = theme === deviceTheme() ? undefined : theme;
  try {
    if (chosen) localStorage.setItem(KEY, chosen);
    else localStorage.removeItem(KEY);
  } catch {
    // Storage can be blocked; the choice then lasts until the page reloads.
  }
  apply(chosen);
}

export function subscribeToTheme(onChange: () => void) {
  const media = window.matchMedia(DARK_QUERY);
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) {
      apply(isTheme(event.newValue) ? event.newValue : undefined);
    }
  };
  listeners.add(onChange);
  media.addEventListener("change", onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    media.removeEventListener("change", onChange);
    window.removeEventListener("storage", onStorage);
  };
}
