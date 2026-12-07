import { readFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * Inter for the images Next.js draws at build time (the social card and the
 * favicon). Satori reads TTF, OTF and WOFF but not WOFF2, so this loads the
 * WOFF files from @fontsource/inter.
 */
export async function loadInter(weight: 400 | 700) {
  const data = await readFile(
    join(
      process.cwd(),
      `node_modules/@fontsource/inter/files/inter-latin-${weight}-normal.woff`
    )
  );
  return { name: "Inter", data, weight, style: "normal" } as const;
}
