import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { RESUME_DATA } from "@/data/resume-data";

const avatarSignatures = {
  "image/jpeg": [0xff, 0xd8, 0xff],
  "image/png": [0x89, 0x50, 0x4e, 0x47],
};

/**
 * The photo as a data URL, for images drawn at build time (the social card
 * and /photo.png), which can't load it by URL.
 */
export async function readAvatar(): Promise<string> {
  const [path] = RESUME_DATA.avatar.src.split("?");
  const media = path.match(
    /(?<name>[^/]+)\.(?<hash>[^./]+)\.(?<extension>[^./]+)$/
  )?.groups;
  if (!media) {
    throw new Error(
      `The avatar ${RESUME_DATA.avatar.src} is not imported from an image file directly in src/data, so build-time images can't draw it.`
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
      `${file} is not a JPEG or PNG, so build-time images can't draw it.`
    );
  }
  return `data:${type};base64,${bytes.toString("base64")}`;
}
