"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";
import {
  getTheme,
  setTheme,
  subscribeToTheme,
  syncThemeColor,
  type Theme,
} from "@/lib/theme";

// Undefined while server rendering: the theme is only known in the browser.
export const useTheme = (): Theme | undefined =>
  useSyncExternalStore(subscribeToTheme, getTheme, () => undefined);

export const toggleTheme = () =>
  setTheme(getTheme() === "dark" ? "light" : "dark");

export function ThemeToggle() {
  const theme = useTheme();
  useEffect(syncThemeColor, []);

  return (
    <button
      type="button"
      className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground print:hidden"
      aria-label="Dark mode"
      aria-pressed={theme && theme === "dark"}
      title={theme && `Switch to ${theme === "dark" ? "light" : "dark"} mode`}
      onClick={toggleTheme}
    >
      {/* CSS picks the icon, so it is right from the first paint. */}
      <MoonIcon className="size-4 dark:hidden" aria-hidden="true" />
      <SunIcon className="hidden size-4 dark:block" aria-hidden="true" />
    </button>
  );
}
