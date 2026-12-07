import { ImageResponse } from "next/og";
import { readAvatar } from "@/lib/avatar";
import { PALETTE } from "@/lib/palette";

export const dynamic = "force-static";

const SIZE = 800;

/**
 * The cutout on the dark photo-circle tint. Search results fill a transparent
 * photo with white, so structured data points Google at this one instead.
 */
export async function GET() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: PALETTE.dark.wash,
      }}
    >
      {/* biome-ignore lint/performance/noImgElement: ImageResponse draws plain img elements */}
      <img src={await readAvatar()} alt="" width={SIZE} height={SIZE} />
    </div>,
    { width: SIZE, height: SIZE }
  );
}
