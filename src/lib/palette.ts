/**
 * Hex copies of the palette in `src/app/globals.css`, for places CSS can't
 * reach: the browser's theme-color, the social card, the favicon and the
 * search thumbnail (/photo.png).
 * Change a colour in globals.css and here together.
 */
export const PALETTE = {
  light: {
    bg: "#fafaf8",
    wash: "#f2f0ed",
    ink: "#1a1815",
    body: "#4a4744",
  },
  dark: {
    bg: "#0d0c0a",
    wash: "#171614",
  },
} as const;
