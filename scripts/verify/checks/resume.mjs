// The PDF resume on /resume, fetched from Google Drive, and the command menu
// action that opens it.
import { RESUME_DATA, read, sources } from "../site.mjs";

export default [
  [
    "/resume serves the PDF resume from Drive, opened in the browser and kept out of search",
    () => {
      const { status, headers, bytes } = read("/resume");
      if (status === 307 && headers.get("location") === RESUME_DATA.resumePdf) {
        return {
          skip: "Drive couldn't be reached, so /resume sent the visitor there",
        };
      }
      if (status !== 200) return `it returned ${status}`;
      if (headers.get("content-type") !== "application/pdf") {
        return `it's served as ${headers.get("content-type")}`;
      }
      if (bytes.toString("latin1", 0, 5) !== "%PDF-") return "it isn't a PDF";
      const disposition = headers.get("content-disposition") ?? "";
      if (!/^inline; filename="[\w-]+\.pdf"$/.test(disposition)) {
        return `Content-Disposition is "${disposition}"`;
      }
      if (!/\bnoindex\b/.test(headers.get("x-robots-tag") ?? "")) {
        return "it has no X-Robots-Tag: noindex";
      }
      if (!/\bs-maxage=\d+/.test(headers.get("cache-control") ?? "")) {
        return "the CDN doesn't cache it, so every visit goes to Drive";
      }
      if (read("/sitemap.xml").includes("/resume"))
        return "the sitemap lists it";
    },
  ],
  [
    "the command menu opens the PDF resume instead of printing the page",
    () => {
      const menu = sources.find(([file]) =>
        file.endsWith("command-menu-dialog.tsx")
      )?.[1];
      if (!menu) return "no command-menu-dialog.tsx";
      if (/window\.print\(/.test(menu)) return "it still prints the page";
      if (!/["']\/resume["']/.test(menu)) return "no action opens /resume";
    },
  ],
];
