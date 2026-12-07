import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { RESUME_DATA } from "@/data/resume-data";
import { getCurrentRole, getPageTitle } from "@/lib/resume";

export const alt = getPageTitle(RESUME_DATA);
export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

const colors = {
  bg: "#fafaf8",
  wash: "#f2f0ed",
  ink: "#1a1815",
  body: "#4a4744",
};

const avatarSignatures = {
  "image/jpeg": [0xff, 0xd8, 0xff],
  "image/png": [0x89, 0x50, 0x4e, 0x47],
};

async function readAvatar() {
  const [path] = RESUME_DATA.avatar.src.split("?");
  const media = path.match(
    /(?<name>[^/]+)\.(?<hash>[^./]+)\.(?<extension>[^./]+)$/
  )?.groups;
  if (!media) {
    throw new Error(
      `The avatar ${RESUME_DATA.avatar.src} is not imported from an image file directly in src/data, so the OG image can't draw it.`
    );
  }
  const file = `src/data/${media.name}.${media.extension}`;
  const bytes = await readFile(join(process.cwd(), file));
  const [type] =
    Object.entries(avatarSignatures).find(([, signature]) =>
      signature.every((byte, index) => bytes[index] === byte)
    ) ?? [];
  if (!type) {
    throw new Error(
      `${file} is not a JPEG or PNG, so the OG image can't draw it.`
    );
  }
  return `data:${type};base64,${bytes.toString("base64")}`;
}

// Satori reads TTF, OTF and WOFF, not WOFF2.
const readInter = (weight: number) =>
  readFile(
    join(
      process.cwd(),
      `node_modules/@fontsource/inter/files/inter-latin-${weight}-normal.woff`
    )
  );

export default async function Image() {
  const [avatar, interRegular, interBold] = await Promise.all([
    readAvatar(),
    readInter(400),
    readInter(700),
  ]);
  const currentRole = getCurrentRole(RESUME_DATA.work);
  // The role line already names the title, so the tagline drops it.
  const tagline = RESUME_DATA.about
    .split(" · ")
    .filter((part) => part !== currentRole?.title)
    .join(" · ");

  return new ImageResponse(
    <div
      style={{
        background: colors.bg,
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "Inter",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
        }}
      >
        <div
          style={{
            display: "flex",
            width: "160px",
            height: "160px",
            borderRadius: "50%",
            overflow: "hidden",
            background: colors.wash,
            marginBottom: "2rem",
          }}
        >
          {/* biome-ignore lint/performance/noImgElement: ImageResponse context requires img element */}
          <img
            src={avatar}
            alt={RESUME_DATA.name}
            style={{ width: "160px", height: "160px", marginTop: "10px" }}
          />
        </div>
        <div
          style={{
            fontSize: "3rem",
            fontWeight: 700,
            color: colors.ink,
          }}
        >
          {RESUME_DATA.name}
        </div>
        {currentRole && (
          <div
            style={{
              fontSize: "1.75rem",
              color: colors.ink,
              marginTop: "0.5rem",
            }}
          >
            {`${currentRole.title} at ${currentRole.company}`}
          </div>
        )}
        <div
          style={{
            fontSize: "1.5rem",
            color: colors.body,
            maxWidth: "1000px",
            lineHeight: "1.4",
            marginTop: "1rem",
          }}
        >
          {tagline}
        </div>
        <div
          style={{ fontSize: "1rem", color: colors.body, marginTop: "2rem" }}
        >
          {new URL(RESUME_DATA.siteUrl).host}
        </div>
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "Inter", data: interRegular, weight: 400, style: "normal" },
        { name: "Inter", data: interBold, weight: 700, style: "normal" },
      ],
    }
  );
}
