import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

/** "PT" monogram; reads at 16px in a tab and 64px on high-DPI screens. */
export default async function Icon() {
  const geistBold = await readFile(
    join(
      process.cwd(),
      "node_modules/geist/dist/fonts/geist-sans/Geist-Bold.ttf"
    )
  );

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#1a1815",
        color: "#fafaf8",
        borderRadius: "14px",
        fontFamily: "Geist",
        fontSize: "34px",
        fontWeight: 700,
        letterSpacing: "-1px",
      }}
    >
      PT
    </div>,
    {
      ...size,
      fonts: [{ name: "Geist", data: geistBold, weight: 700, style: "normal" }],
    }
  );
}
