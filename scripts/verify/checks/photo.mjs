// The photo: a clean, transparent cutout, served sharp.
import { inflateSync } from "node:zlib";
import { avatarBytes, decode, html, pngChunks } from "../site.mjs";

export default [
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
      const missing = [
        "size-32",
        "rounded-full",
        "overflow-hidden",
        "bg-muted",
      ].filter((token) => !tokens.has(token));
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
];
