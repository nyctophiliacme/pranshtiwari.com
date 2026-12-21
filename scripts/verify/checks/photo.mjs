// The photo: a clean, transparent cutout, served sharp.
import { readdirSync, readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import {
  avatarBytes,
  decode,
  html,
  jsonLdScripts,
  pngChunks,
  RESUME_DATA,
  read,
  repoFile,
} from "../site.mjs";

export default [
  [
    "each logo is a small square PNG without metadata, and every one is in use",
    () => {
      const dir = repoFile("src/data/logos/");
      const files = readdirSync(dir);
      if (files.length === 0) return "no logos in src/data/logos";
      const data = readFileSync(repoFile("src/data/resume-data.ts"), "utf8");
      const problems = files.flatMap((file) => {
        if (!file.endsWith(".png")) return [`${file} is not a PNG`];
        const chunks = pngChunks(readFileSync(new URL(file, dir)));
        const header = chunks.find(({ type }) => type === "IHDR")?.data;
        if (!header) return [`${file} is not a PNG`];
        const [width, height] = [
          header.readUInt32BE(0),
          header.readUInt32BE(4),
        ];
        const found = [];
        // 96px keeps a 24px logo sharp on 3x screens; much more is wasted bytes.
        if (width !== height || width < 72 || width > 128)
          found.push(`${file} is ${width}x${height}, not 72 to 128px square`);
        const meta = chunks
          .map(({ type }) => type)
          .filter((type) => ["eXIf", "tEXt", "iTXt", "zTXt"].includes(type));
        if (meta.length > 0) found.push(`${file} carries ${meta.join(", ")}`);
        if (!data.includes(`"./logos/${file}"`))
          found.push(`${file} isn't used in resume-data.ts`);
        return found;
      });
      if (problems.length > 0) return problems.join("; ");
    },
  ],
  [
    "the avatar carries no EXIF, XMP or text metadata",
    () => {
      const found = pngChunks(avatarBytes())
        .map(({ type }) => type)
        .filter((type) => ["eXIf", "tEXt", "iTXt", "zTXt"].includes(type));
      if (found.length > 0) return `found ${found.join(", ")}`;
    },
  ],
  [
    "the photo is a transparent cutout in a tinted circle",
    () => {
      const bytes = avatarBytes();
      const chunks = pngChunks(bytes);
      const header = chunks.find(({ type }) => type === "IHDR")?.data;
      if (!header) return "avatar is not a PNG";
      const [depth, colorType, , , interlace] = header.subarray(8, 13);
      if (depth !== 8 || colorType !== 6 || interlace !== 0) {
        return `avatar is not 8-bit RGBA (depth ${depth}, color type ${colorType})`;
      }
      const pixels = inflateSync(
        Buffer.concat(
          chunks.filter(({ type }) => type === "IDAT").map(({ data }) => data)
        )
      );
      // Row 0, pixel 0: every PNG filter leaves the first pixel of the first row as is.
      if (pixels[4] !== 0)
        return `top-left corner alpha is ${pixels[4]}, not transparent`;
      const circle = html.match(
        /<div class="([^"]*)"><img\b[^>]*alt="[^"]*profile picture"/
      )?.[1];
      if (!circle) return "the photo has no wrapper";
      const tokens = new Set(circle.split(/\s+/));
      // Its size per screen width is checked in look.mjs.
      const missing = ["rounded-full", "overflow-hidden", "bg-muted"].filter(
        (token) => !tokens.has(token)
      );
      if (missing.length > 0) return `the circle lacks ${missing.join(", ")}`;
    },
  ],
  [
    "the photo is served sharp on high-density screens",
    () => {
      const img =
        html.match(/<img\b[^>]*alt="[^"]*profile picture"[^>]*>/)?.[0] ?? "";
      const srcset = decode(img.match(/srcSet="([^"]*)"/)?.[1] ?? "");
      const candidates = srcset.split(", ").filter(Boolean);
      const widths = candidates.map((candidate) =>
        Number(candidate.match(/[?&]w=(\d+)/)?.[1] ?? 0)
      );
      const problems = [];
      if (!candidates.every((candidate) => /[?&]q=90\b/.test(candidate)))
        problems.push("quality is not 90");
      const shown = Number(img.match(/\bwidth="(\d+)"/)?.[1] ?? 0);
      if (!widths.some((width) => width >= 3 * shown)) {
        problems.push(
          `largest size is ${Math.max(0, ...widths)}px, under 3x of ${shown}`
        );
      }
      if (problems.length > 0) return problems.join("; ");
    },
  ],
  [
    "Google's preferred image is the photo on the dark circle tint",
    () => {
      const expected = new URL("/photo.png", RESUME_DATA.siteUrl).href;
      const page = jsonLdScripts
        .map((json) => JSON.parse(json))
        .find((node) => node["@type"] === "ProfilePage");
      const problems = [];
      if (page?.primaryImageOfPage !== expected) {
        problems.push(`primaryImageOfPage is ${page?.primaryImageOfPage}`);
      }
      if (page?.mainEntity?.image !== expected) {
        problems.push(`the Person's image is ${page?.mainEntity?.image}`);
      }
      const bytes = read("/photo.png");
      if (!bytes) return [...problems, "/photo.png is not served"].join("; ");
      const chunks = pngChunks(bytes);
      const header = chunks.find(({ type }) => type === "IHDR")?.data;
      if (!header) return [...problems, "/photo.png is not a PNG"].join("; ");
      const [width, height] = [header.readUInt32BE(0), header.readUInt32BE(4)];
      if (width !== height || width < 800) {
        problems.push(`/photo.png is ${width}x${height}, not a square of 800+`);
      }
      const [depth, colorType] = header.subarray(8, 10);
      const pixels = inflateSync(
        Buffer.concat(
          chunks.filter(({ type }) => type === "IDAT").map(({ data }) => data)
        )
      );
      // Byte 0 is the row's filter type; the first pixel of row 0 is stored as is.
      const corner = [...pixels.subarray(1, colorType === 6 ? 5 : 4)];
      const tint = [0x17, 0x16, 0x14, 0xff].slice(0, corner.length);
      if (depth !== 8 || corner.join() !== tint.join()) {
        problems.push(`/photo.png corner is ${corner}, not the tint ${tint}`);
      }
      if (problems.length > 0) return problems.join("; ");
    },
  ],
];
