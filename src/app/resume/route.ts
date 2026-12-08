import { RESUME_DATA } from "@/data/resume-data";

// The PDF lives on Google Drive, so the owner updates it by uploading a new
// version there, with no deploy. Each request fetches it, and Vercel's CDN
// keeps a copy for an hour, so a new version shows up within about an hour.
export const dynamic = "force-dynamic";

const DRIVE_ID = RESUME_DATA.resumePdf.match(/\/file\/d\/([\w-]+)/)?.[1];
const DOWNLOAD = `https://drive.google.com/uc?export=download&id=${DRIVE_ID}`;
const FILE_NAME = `${RESUME_DATA.name.replaceAll(" ", "_")}_Resume.pdf`;

export async function GET() {
  try {
    const response = await fetch(DOWNLOAD, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    const bytes = new Uint8Array(await response.arrayBuffer());
    // Drive answers some failures with an HTML page and a 200, so look at
    // the bytes, not just the status.
    if (
      response.ok &&
      new TextDecoder().decode(bytes.subarray(0, 5)) === "%PDF-"
    ) {
      return new Response(bytes, {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `inline; filename="${FILE_NAME}"`,
          "Cache-Control":
            "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
          "X-Robots-Tag": "noindex",
        },
      });
    }
  } catch {
    // Drive is down or slow: send the visitor there instead.
  }
  return new Response(null, {
    status: 307,
    headers: { Location: RESUME_DATA.resumePdf, "Cache-Control": "no-store" },
  });
}
