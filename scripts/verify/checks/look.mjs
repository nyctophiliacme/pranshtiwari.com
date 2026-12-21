// Look and feel: fonts, sizes, colours, dark mode and motion.
import {
  decode,
  html,
  RESUME_DATA,
  SECTION_TITLES,
  sections,
  sources,
  stylesheets,
} from "../site.mjs";

export default [
  [
    "no text class below 9px",
    () => {
      const sizes = [...html.matchAll(/\btext-\[(\d+(?:\.\d+)?)px\]/g)];
      const small = new Set(
        sizes.map(([, px]) => Number(px)).filter((px) => px < 9)
      );
      if (small.size > 0) return `found ${[...small].join("px, ")}px`;
    },
  ],
  [
    "tag separators keep the dot on the tag's line",
    () => {
      const tagLists = {
        Skills: RESUME_DATA.work.map(({ badges }) => badges),
        "Technologies used": RESUME_DATA.projects.map(
          ({ techStack }) => techStack
        ),
      };
      const problems = [];
      for (const [label, tagSets] of Object.entries(tagLists)) {
        const filled = tagSets.filter((tags) => tags.length > 0);
        const expected = filled.reduce((sum, tags) => sum + tags.length - 1, 0);
        const lists =
          html.match(
            new RegExp(`<ul\\b[^>]*aria-label="${label}".*?</ul>`, "gs")
          ) ?? [];
        const separators = lists.flatMap((list) =>
          [
            ...list.matchAll(
              /<span\b[^>]*aria-hidden="true"[^>]*>([^<]*)<\/span>/g
            ),
          ].map(([, text]) => text)
        );
        if (lists.length !== filled.length || separators.length !== expected) {
          problems.push(
            `${lists.length} "${label}" lists with ${separators.length} separators, expected ${filled.length} with ${expected}`
          );
        }
        const breaking = separators.filter(
          (text) => !text.startsWith("\u00a0")
        );
        if (breaking.length > 0) {
          problems.push(
            `${breaking.length} "${label}" separators without a no-break space`
          );
        }
      }
      if (problems.length > 0) return problems.join("; ");
    },
  ],
  [
    "colors come from the theme tokens",
    () => {
      const literal =
        /\b[a-z]+-(?:(?:black|white)\b|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}|\[(?:#|hsl|rgb|oklch))/g;
      const found = sources.flatMap(([file, source]) =>
        (source.match(literal) ?? []).map((match) => `${file}: ${match}`)
      );
      if (found.length > 0) return `found ${found.join(", ")}`;
    },
  ],
  [
    "every enter and exit animation class is motion-safe",
    () => {
      const enterExit =
        /^(?:animate-(?:in|out)|(?:fade|zoom|spin)-(?:in|out)(?:-.+)?|slide-(?:in-from|out-to)-.+)$/;
      const found = sources.flatMap(([file, source]) =>
        (source.match(/[^\s"'`]+/g) ?? [])
          .filter((token) => enterExit.test(token.split(":").at(-1)))
          .filter((token) => !token.includes("motion-safe:"))
          .map((token) => `${file}: ${token}`)
      );
      if (found.length > 0) return `found ${found.join(", ")}`;
    },
  ],
  [
    "preloads only the two fonts the page uses",
    () => {
      const fonts =
        html.match(/<link rel="preload" href="[^"]*" as="font"/g)?.length ?? 0;
      if (fonts !== 2) return `preloads ${fonts}`;
    },
  ],
  [
    "the name and every section and entry heading use the sans font",
    () => {
      const headings = [...html.matchAll(/<(h[123])\b([^>]*)>/g)];
      const plain = headings
        .filter(([, , attrs]) => !/class="[^"]*\bfont-sans\b/.test(attrs))
        .map(([, tag]) => tag);
      if (headings.length === 0) return "no headings";
      if (plain.length > 0)
        return `${plain.length} without font-sans: ${[...new Set(plain)].join(", ")}`;
      if (/font-pixel|geist-pixel/i.test(html))
        return "pixel font still referenced";
    },
  ],
  [
    "no content starts invisible behind an entrance animation",
    () => {
      const css = sources
        .filter(([file]) => file.endsWith(".css"))
        .map(([, source]) => source)
        .join("\n");
      const hidden = [
        ...css.matchAll(
          /@keyframes\s+([\w-]+)\s*{\s*from\s*{[^}]*opacity:\s*0[;\s]/g
        ),
      ];
      const used = hidden.filter(([, name]) =>
        new RegExp(`animation:[^;]*\\b${name}\\b`).test(css)
      );
      if (used.length > 0)
        return `keyframes ${used.map(([, name]) => name).join(", ")} start at opacity 0`;
      if (/animate-fade-in/.test(html)) return "page uses animate-fade-in";
    },
  ],
  [
    "the device theme applies until the visitor picks one",
    () => {
      const head = html.slice(0, html.indexOf("<body"));
      if (/<html\b[^>]*data-theme/.test(html))
        return "<html> ships a data-theme";
      const scripts = [
        ...head.matchAll(/<script\b[^>]*>(.*?)<\/script>/gs),
      ].map(([, code]) => code);
      if (
        !scripts.some(
          (code) =>
            /localStorage\.getItem\("theme"\)/.test(code) &&
            /dataset\.theme/.test(code)
        )
      ) {
        return "no <head> script applies the saved theme before the page paints";
      }
    },
  ],
  [
    "dark styles follow the device setting until the visitor picks a theme",
    () => {
      const css = stylesheets.join("\n");
      if (!css) return "the page links no stylesheet";
      const blocks = [];
      for (const match of css.matchAll(/@media([^{]*)\{/g)) {
        let depth = 1;
        let end = match.index + match[0].length;
        while (depth > 0 && end < css.length) {
          if (css[end] === "{") depth++;
          if (css[end] === "}") depth--;
          end++;
        }
        blocks.push({
          query: match[1].replace(/\s+/g, ""),
          body: css.slice(match.index, end),
        });
      }
      const problems = [];
      if (
        !blocks.some(
          ({ query, body }) =>
            query.includes("prefers-color-scheme:dark") &&
            /:root:not\(\[data-theme=["']?light["']?\]\)/.test(body)
        )
      ) {
        problems.push("no device-dark rule that yields to a light choice");
      }
      if (!/:root\[data-theme=["']?dark["']?\]/.test(css)) {
        problems.push("no rule for a dark choice");
      }
      if (problems.length > 0) return problems.join("; ");
    },
  ],
  [
    "the header has a dark-mode switch",
    () => {
      const header = html.match(/<header\b.*?<\/header>/s)?.[0] ?? "";
      const button = header.match(
        /<button\b[^>]*aria-label="Dark mode"[^>]*>/
      )?.[0];
      if (!button) return 'no "Dark mode" button in the header';
      if (!/type="button"/.test(button)) return "the button has no type";
    },
  ],
  [
    "on screen, descriptions are 15px, other text 14px or larger, and section headings 22px",
    () => {
      const PX = { xs: 12, sm: 14, base: 16, lg: 18, xl: 20 };
      const sizesIn = (classes) =>
        classes
          .split(/\s+/)
          .map((token) =>
            token.match(/^text-(?:(xs|sm|base|lg|xl)|\[(\d+)px\])$/)
          )
          .filter(Boolean)
          .map(([token, named, px]) => [token, named ? PX[named] : Number(px)]);
      const classLists = (fragment) =>
        [...fragment.matchAll(/class="([^"]*)"/g)].map(
          ([, classes]) => classes
        );
      const problems = [];
      for (const key of Object.keys(SECTION_TITLES)) {
        const section = sections.get(SECTION_TITLES[key]);
        if (section === undefined) continue;
        const lists = classLists(section);
        const small = lists
          .flatMap(sizesIn)
          .filter(([, px]) => px < 14)
          .map(([token]) => token);
        if (small.length > 0)
          problems.push(
            `${SECTION_TITLES[key]}: ${[...new Set(small)].join(", ")}`
          );
        // Descriptions and bullets are the reading text: text-pretty blocks.
        const prose = lists
          .filter((classes) => /\btext-pretty\b/.test(classes))
          .flatMap(sizesIn)
          .filter(([, px]) => px < 15)
          .map(([token]) => token);
        if (prose.length > 0)
          problems.push(
            `${SECTION_TITLES[key]} text: ${[...new Set(prose)].join(", ")}`
          );
      }
      const headings = [...html.matchAll(/<h2\b[^>]*>/g)].map(([tag]) => tag);
      const small = headings.filter(
        (tag) =>
          !classLists(tag)
            .flatMap(sizesIn)
            .some(([, px]) => px >= 22)
      );
      if (small.length > 0)
        problems.push(`${small.length} section headings under 22px`);
      if (problems.length > 0) return problems.join("; ");
    },
  ],
  [
    "the page has no print layout: no print styles, page setup or print-only parts",
    () => {
      const problems = [];
      const classes = [...html.matchAll(/class="([^"]*)"/g)]
        .flatMap(([, list]) => list.split(/\s+/))
        .filter((token) => token.startsWith("print:"));
      if (classes.length > 0)
        problems.push(`${classes.length} print: classes in the page`);
      const css = stylesheets.join("\n");
      if (/@media[^{]*\bprint\b/.test(css)) problems.push("@media print rules");
      if (/@page\b/.test(css)) problems.push("an @page rule");
      if (/@media[^{]*\bscreen\b/.test(css))
        problems.push("styles scoped to screen");
      if (problems.length > 0) return problems.join("; ");
    },
  ],
  [
    "the command-menu hint shows the shortcut without a plus",
    () => {
      const hint = html.match(/<p\b[^>]*>Press.*?<\/p>/s)?.[0];
      if (!hint) return "no hint";
      if (/\+J/.test(hint)) return "hint shows +J";
      if (!/>J</.test(hint) && !/\bJ<\/kbd>/.test(hint)) return "hint lacks J";
    },
  ],
  [
    "skill labels stay on one line and hyphenated skills don't split",
    () => {
      const list = sections
        .get(SECTION_TITLES.skills)
        ?.match(/<dl\b.*?<\/dl>/s)?.[0];
      if (!list) return "no skills list";
      const problems = [];
      if (!/<dl\b[^>]*\bsm:grid-cols-\[max-content_1fr\]/.test(list)) {
        problems.push("label column doesn't fit its longest label");
      }
      const wrapping = [...list.matchAll(/<dt\b([^>]*)>(.*?)<\/dt>/gs)]
        .filter(([, attributes]) => !/\bwhitespace-nowrap\b/.test(attributes))
        .map(([, , name]) => decode(name));
      if (wrapping.length > 0)
        problems.push(`labels can wrap: ${wrapping.join(", ")}`);
      const split = [...list.matchAll(/<dd\b[^>]*>(.*?)<\/dd>/gs)].flatMap(
        ([, values]) =>
          [
            ...values
              .replace(/<span class="whitespace-nowrap">[^<]*<\/span>/g, "")
              .matchAll(/[\w.]+-[\w.]+/g),
          ].map(([word]) => word)
      );
      if (split.length > 0)
        problems.push(`can split at the hyphen: ${split.join(", ")}`);
      if (problems.length > 0) return problems.join("; ");
    },
  ],
  [
    // The title's longest unbreakable part, the gap and the photo need about 394px, so narrower phones stack them.
    "on phones narrower than 400px the photo sits above the name, so it is never cut off",
    () => {
      const header = html.match(/<header\b[^>]*>/)?.[0];
      if (!header) return "no header";
      const problems = [];
      if (!/\bflex-col-reverse\b/.test(header))
        problems.push("header doesn't stack the photo above the name");
      if (!/\bmin-\[400px\]:flex-row\b/.test(header))
        problems.push("header doesn't go side by side from 400px");
      const photo = html.match(
        /<div class="([^"]*)"><img\b[^>]*alt="[^"]*profile picture"/
      )?.[1];
      if (!photo) return "no photo";
      if (
        !/\bsize-24\b/.test(photo) ||
        !/\bmin-\[400px\]:size-32\b/.test(photo)
      )
        problems.push(
          "photo isn't 96px when stacked and 128px beside the name"
        );
      const css = stylesheets.join("\n");
      if (!/@media \(min-width:\s*400px\)/.test(css))
        problems.push("the stylesheet has no 400px rule");
      if (problems.length > 0) return problems.join("; ");
    },
  ],
  [
    "the name and headings use Inter, and Geist Sans is gone",
    () => {
      const css = stylesheets.join("\n");
      const problems = [];
      if (!/@font-face\{[^}]*font-family:\s*["']?Inter["']?[;,]/.test(css))
        problems.push("no Inter @font-face");
      if (!/\.font-sans\{font-family:var\(--font-inter\)/.test(css))
        problems.push(".font-sans doesn't use --font-inter");
      if (/--font-geist-sans/.test(css + html))
        problems.push("Geist Sans is still loaded");
      if (!/<h1\b[^>]*class="[^"]*\bfont-sans\b/.test(html))
        problems.push("the name isn't font-sans");
      if (problems.length > 0) return problems.join("; ");
    },
  ],
  [
    "the two dark palettes in globals.css match",
    () => {
      const [, css] =
        sources.find(([file]) => file === "app/globals.css") ?? [];
      if (css === undefined) return "no src/app/globals.css";
      const block = (selector) => {
        const start = css.indexOf(`${selector} {`);
        if (start === -1) throw new Error(`no ${selector} block`);
        return css
          .slice(start, css.indexOf("}", start))
          .split("\n")
          .slice(1)
          .map((line) => line.trim())
          .filter(Boolean)
          .join(" ");
      };
      const device = block(':root:not([data-theme="light"])');
      const chosen = block(':root[data-theme="dark"]');
      if (device !== chosen) return `device: ${device} / chosen: ${chosen}`;
    },
  ],
];
