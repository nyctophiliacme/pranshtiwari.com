import { ImageResponse } from "next/og";
import { loadInter } from "@/lib/og-fonts";
import { PALETTE } from "@/lib/palette";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

/** "PT" monogram; reads at 16px in a tab and 64px on high-DPI screens. */
export default async function Icon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: PALETTE.light.ink,
        color: PALETTE.light.bg,
        borderRadius: "14px",
        fontFamily: "Inter",
        fontSize: "34px",
        fontWeight: 700,
        letterSpacing: "-1px",
      }}
    >
      PT
    </div>,
    { ...size, fonts: [await loadInter(700)] }
  );
}
