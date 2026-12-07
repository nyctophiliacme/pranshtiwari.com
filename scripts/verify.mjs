import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import module, { createRequire } from "node:module";
import { createServer } from "node:net";
import { inflateSync } from "node:zlib";
import { setTimeout as sleep } from "node:timers/promises";

if (!module.registerHooks) {
  console.error(
    `pnpm verify needs Node 22.15 or later for module.registerHooks. This is Node ${process.version}.`
  );
  process.exit(1);
}

const stubImages = (url, context, nextLoad) =>
  /\.(png|jpg|jpeg|gif|webp|avif|ico|bmp|svg)$/i.test(url)
    ? { format: "module", source: "export default {}", shortCircuit: true }
    : nextLoad(url, context);
const loadTypeScriptAsModules = (url, context, nextLoad) =>
  nextLoad(
    url,
    url.endsWith(".ts") ? { ...context, format: "module-typescript" } : context
  );
module.registerHooks({ load: stubImages });
module.registerHooks({ load: loadTypeScriptAsModules });
const { RESUME_DATA, SECTION_TITLES } = await import(
  "../src/data/resume-data.ts"
);
const inline = await import("../src/lib/inline.ts").catch((error) => ({
  error,
}));

const roles = () => RESUME_DATA.work.flatMap((job) => job.roles);
const highlights = () => [
  ...roles().flatMap((role) => role.highlights),
  ...RESUME_DATA.education.flatMap((school) => school.highlights ?? []),
];
const richTexts = () => [
  ...roles().flatMap(({ description }) => (description ? [description] : [])),
  ...highlights().map(({ text }) => text),
];
const INLINE_LINK = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
const inlineLinks = () =>
  richTexts().flatMap((text) =>
    [...text.matchAll(INLINE_LINK)].map(([, label, url]) => ({ label, url }))
  );
const hasRoles = RESUME_DATA.work.every((job) => Array.isArray(job.roles));

// Check what the built site serves, not where Next.js keeps its files: that
// layout changes between hosts (Vercel's build adapter moves it).
const ROUTES = [
  "/",
  "/index.txt",
  "/index.md",
  "/llms.txt",
  "/robots.txt",
  "/sitemap.xml",
];
const freePort = () =>
  new Promise((resolve, reject) => {
    const probe = createServer()
      .once("error", reject)
      .listen(0, "127.0.0.1", () => {
        const { port } = probe.address();
        probe.close(() => resolve(port));
      });
  });
const fetchBuiltSite = async () => {
  const port = await freePort();
  const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
  const server = spawn(
    process.execPath,
    [next, "start", "--port", String(port), "--hostname", "127.0.0.1"],
    { stdio: ["ignore", "ignore", "inherit"] }
  );
  const exited = new Promise((resolve) => server.once("exit", resolve));
  try {
    const get = (route) =>
      fetch(`http://127.0.0.1:${port}${route}`, {
        headers: { accept: "text/html" },
        redirect: "manual",
      });
    for (let tries = 0; ; tries++) {
      if (server.exitCode !== null) {
        throw new Error(`next start exited with code ${server.exitCode}`);
      }
      try {
        await get("/");
        break;
      } catch (error) {
        if (tries === 120) {
          throw new Error(`next start did not answer in 30s: ${error.message}`);
        }
        await sleep(250);
      }
    }
    const pages = {};
    for (const route of ROUTES) {
      const response = await get(route);
      if (response.status !== 200) {
        throw new Error(`${route} returned ${response.status}`);
      }
      pages[route] = await response.text();
    }
    const styles = pages["/"].matchAll(
      /<link rel="stylesheet" href="(\/_next\/[^"]+\.css)"/g
    );
    for (const [, href] of styles) {
      const response = await get(href);
      if (response.status !== 200) {
        throw new Error(`${href} returned ${response.status}`);
      }
      pages[href] = await response.text();
    }
    return pages;
  } finally {
    server.kill();
    await exited;
  }
};
const pages = await fetchBuiltSite();
const read = (route) => pages[route];
const avatarBytes = () => {
  const file = ["avatar.png", "avatar.jpg"].find((name) =>
    existsSync(new URL(`../src/data/${name}`, import.meta.url))
  );
  return readFileSync(new URL(`../src/data/${file}`, import.meta.url));
};
const pngChunks = (bytes) => {
  if (bytes.readUInt32BE(0) !== 0x89504e47) return [];
  const chunks = [];
  for (let i = 8; i + 8 <= bytes.length; ) {
    const length = bytes.readUInt32BE(i);
    const type = bytes.toString("latin1", i + 4, i + 8);
    chunks.push({ type, data: bytes.subarray(i + 8, i + 8 + length) });
    i += 12 + length;
  }
  return chunks;
};
const stylesheets = Object.entries(pages)
  .filter(([route]) => route.endsWith(".css"))
  .map(([, css]) => css);

const html = read("/");
const sources = readdirSync(new URL("../src", import.meta.url), {
  recursive: true,
})
  .filter((file) => /\.(tsx?|css)$/.test(file))
  .map((file) => [
    file,
    readFileSync(new URL(`../src/${file}`, import.meta.url), "utf8"),
  ]);
const jsonLdScripts = [
  ...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs),
].map(([, json]) => json);

const entities = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#x27;": "'",
};
const decode = (text) =>
  text.replace(/&(?:amp|lt|gt|quot|#x27);/g, (entity) => entities[entity]);
const meta = (key) =>
  html.match(
    new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`)
  )?.[1];
const isSiteUrl = (url) =>
  url !== undefined && new URL(url).href === new URL(RESUME_DATA.siteUrl).href;

const hrefs = (fragment) =>
  [...fragment.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map(([, href]) => href);

const showsUrl = (text, href) => {
  const link = new URL(href);
  return ["", "www."].some((www) => {
    const shown = URL.parse(`${link.protocol}//${www}${text}`);
    return (
      shown?.host === link.host &&
      [shown.pathname, `${shown.pathname}/`].includes(link.pathname) &&
      shown.search === link.search &&
      shown.hash === link.hash
    );
  });
};

const headings = [...html.matchAll(/<h2\b[^>]*>(.*?)<\/h2>/gs)].map(
  ([, text]) => decode(text)
);
const sections = new Map(
  [
    ...html.matchAll(
      /<section\b[^>]*>\s*<h2\b[^>]*>(.*?)<\/h2>(.*?)<\/section>/gs
    ),
  ].map(([, heading, body]) => [decode(heading), body])
);
const hasData = (key) => RESUME_DATA[key].length > 0;
const articles = (key) => {
  if (!hasData(key)) return [];
  const section = sections.get(SECTION_TITLES[key]);
  if (section === undefined) {
    throw new Error(`no "${SECTION_TITLES[key]}" section`);
  }
  const found = [...section.matchAll(/<article\b.*?<\/article>/gs)].map(
    ([article]) => article
  );
  if (found.length !== RESUME_DATA[key].length) {
    throw new Error(
      `${found.length} articles in "${SECTION_TITLES[key]}" for ${RESUME_DATA[key].length} entries`
    );
  }
  return found;
};

const styledText = read("/index.txt");
const text = styledText.replace(/\x1b\[[0-9;]*m/g, "");
const markdown = read("/index.md");
const llms = read("/llms.txt");
const unescape = (md) => md.replace(/\\([!-/:-@[-`{-~])/g, "$1");
const site = new URL(RESUME_DATA.siteUrl).origin;

const dimLineAfterBlankLine = /(?<=\n\n) {2}\x1b\[2m([^\x1b\n]+)\x1b\[0m$/gm;
const sectionHeadings = [
  ["page", headings, (title) => title],
  [
    "text",
    [...styledText.matchAll(dimLineAfterBlankLine)].map(([, title]) => title),
    (title) => title.toLowerCase(),
  ],
  [
    "markdown",
    [...markdown.matchAll(/^## (.*)$/gm)].map(([, title]) => unescape(title)),
    (title) => title,
  ],
];
const showing = (title) =>
  sectionHeadings
    .filter(([, found, shown]) => found.includes(shown(title)))
    .map(([version]) => version);

const entryName = {
  work: ({ company }) => company,
  education: ({ school }) => school,
  projects: ({ title }) => title,
  blog: ({ title }) => title,
};
const entryNames = Object.keys(SECTION_TITLES)
  .filter((key) => key in entryName)
  .flatMap((key) => RESUME_DATA[key].map(entryName[key]));

const dataLinks = [
  RESUME_DATA.locationLink,
  RESUME_DATA.personalWebsiteUrl,
  ...RESUME_DATA.contact.social.map(({ url }) => url),
  ...RESUME_DATA.work.map(({ link }) => link),
  ...RESUME_DATA.projects.map(({ link }) => link),
  ...(RESUME_DATA.blog ?? []).map(({ url }) => url),
  ...(RESUME_DATA.education ?? []).map(({ link }) => link),
  ...(hasRoles ? inlineLinks().map(({ url }) => url) : []),
].filter(Boolean);

const checks = [
  [
    "exactly one <h1>",
    () => {
      const count = html.match(/<h1[\s>]/g)?.length ?? 0;
      if (count !== 1) return `found ${count}`;
    },
  ],
  [
    "no list inside a heading",
    () => {
      const headings = [...html.matchAll(/<(h[1-6])\b[^>]*>(.*?)<\/\1>/gs)];
      const nested = headings.filter(([, , inner]) =>
        /<(ul|ol)[\s>]/.test(inner)
      );
      if (nested.length > 0) return `found ${nested.length}`;
    },
  ],
  [
    'no role="feed"',
    () => {
      const count = html.match(/role="feed"/g)?.length ?? 0;
      if (count > 0) return `found ${count}`;
    },
  ],
  [
    "JSON-LD parses",
    () => {
      if (jsonLdScripts.length === 0) return "no JSON-LD script";
      for (const json of jsonLdScripts) JSON.parse(json);
    },
  ],
  [
    "exactly one <title> in <head>",
    () => {
      const head = html.match(/<head\b[^>]*>(.*?)<\/head>/s)?.[1] ?? "";
      const titles = head.match(/<title[\s>]/g)?.length ?? 0;
      if (titles !== 1) return `found ${titles}`;
    },
  ],
  [
    "og:image is present",
    () => {
      if (!/<meta property="og:image" content="[^"]+"/.test(html)) {
        return "no og:image meta tag";
      }
    },
  ],
  ...Object.entries(SECTION_TITLES).map(([key, heading]) =>
    hasData(key)
      ? [
          `"${heading}" heading renders in the page, the text, and the markdown`,
          () => {
            const missing = sectionHeadings
              .map(([version]) => version)
              .filter((version) => !showing(heading).includes(version));
            if (missing.length > 0) return `missing in ${missing.join(", ")}`;
          },
        ]
      : [
          `empty ${key} hides the "${heading}" heading`,
          () => {
            if (showing(heading).length > 0) {
              return `found in ${showing(heading).join(", ")}`;
            }
          },
        ]
  ),
  [
    "the page, the text, and the markdown list the sections in one order",
    () => {
      const titles = Object.entries(SECTION_TITLES)
        .filter(([key]) => hasData(key))
        .map(([, title]) => title);
      const wrong = sectionHeadings.filter(
        ([, found, shown]) => found.join("\n") !== titles.map(shown).join("\n")
      );
      if (wrong.length > 0) {
        return wrong
          .map(([version, found]) => `${version} has ${found.join(", ")}`)
          .join("; ");
      }
    },
  ],
  [
    "canonical URL is siteUrl",
    () => {
      const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
      if (!isSiteUrl(canonical)) return `canonical is ${canonical}`;
    },
  ],
  [
    "og:url is siteUrl and og:site_name is set",
    () => {
      if (!isSiteUrl(meta("og:url"))) return `og:url is ${meta("og:url")}`;
      if (!meta("og:site_name")) return "no og:site_name";
    },
  ],
  [
    "twitter:creator matches the X link",
    () => {
      const x = RESUME_DATA.contact.social.find(({ icon }) => icon === "x");
      const expected =
        x && `@${new URL(x.url).pathname.split("/").find(Boolean)}`;
      const creator = meta("twitter:creator");
      if (creator !== expected) return `expected ${expected}, found ${creator}`;
    },
  ],
  [
    "JSON-LD has one Person and no estimatedSalary",
    () => {
      const jsonLd = jsonLdScripts.join("\n");
      const people = jsonLd.match(/"@type":"Person"/g)?.length ?? 0;
      if (people !== 1) return `found ${people} Person objects`;
      if (jsonLd.includes("estimatedSalary")) return "has estimatedSalary";
    },
  ],
  [
    "title names the current role",
    () => {
      const role = roles().find(({ end }) => end === null)?.title ?? "Resume";
      const title = decode(html.match(/<title>(.*?)<\/title>/)?.[1] ?? "");
      if (!title.includes(role)) return `"${title}" lacks "${role}"`;
    },
  ],
  [
    "generated robots.txt allows /_next/",
    () => {
      if (/^Disallow:\s*\/_next\//im.test(read("/robots.txt"))) {
        return "disallows /_next/";
      }
    },
  ],
  ...[
    ["projects", ({ title }) => title, ({ link }) => link],
    ["blog", ({ title }) => title, ({ url }) => url],
  ].map(([key, nameOf, linkOf]) => [
    `every ${key} link prints a URL outside the heading that leads to it`,
    () => {
      const missing = [];
      const problems = [];
      for (const [index, article] of articles(key).entries()) {
        const item = RESUME_DATA[key][index];
        const title = nameOf(item);
        const link = linkOf(item);
        if (!link) continue;
        const heading = article.match(/<h3\b.*?<\/h3>/s)?.[0] ?? "";
        const texts = [
          ...article.replace(heading, "").matchAll(/>([^<]+)</g),
        ].map(([, text]) => decode(text));
        if (!heading || !texts.some((text) => showsUrl(text, link))) {
          missing.push(link);
        }
        const links = hrefs(article).map(decode);
        if (links.length !== 2) {
          problems.push(`${title} has ${links.length} links, expected 2`);
        }
        for (const href of links.filter((href) => href !== link)) {
          problems.push(`${title} links to ${href}`);
        }
      }
      if (missing.length > 0) problems.unshift(`missing ${missing.join(", ")}`);
      if (problems.length > 0) return problems.join("; ");
    },
  ]),
  [
    "the print contact row has every contact link",
    () => {
      const header = html.match(/<header\b.*?<\/header>/s)?.[0] ?? "";
      const buttons = header.match(
        /<ul\b[^>]*aria-label="Contact links"[^>]*>.*?<\/ul>/s
      )?.[0];
      if (!buttons) return "no contact links list";
      const printed = [
        ...header
          .replace(buttons, "")
          .matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>[^<]+<\/a>/g),
      ].map(([, href]) => href);
      const links = hrefs(buttons);
      const { personalWebsiteUrl, contact } = RESUME_DATA;
      const contacts = [
        personalWebsiteUrl,
        contact.email && `mailto:${contact.email}`,
        contact.tel && `tel:${contact.tel}`,
        ...contact.social.map(({ url }) => url),
      ].filter(Boolean);
      if (links.length !== contacts.length) {
        const shown = links.map(decode);
        return [
          `${links.length} contact links for ${contacts.length} contacts`,
          ...contacts
            .filter((href) => !shown.includes(href))
            .map((href) => `no link for ${href}`),
          ...shown
            .filter((href) => !contacts.includes(href))
            .map((href) => `extra link ${href}`),
        ].join(", ");
      }
      const missing = links.filter((href) => !printed.includes(href));
      if (missing.length > 0) return `missing ${missing.join(", ")}`;
    },
  ],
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
    "each entry lists its tags once",
    () => {
      const entries = [
        ...articles("work").map((article, index) => [
          article,
          RESUME_DATA.work[index].company,
          RESUME_DATA.work[index].badges,
        ]),
        ...articles("projects").map((article, index) => [
          article,
          RESUME_DATA.projects[index].title,
          RESUME_DATA.projects[index].techStack,
        ]),
      ];
      const wrong = entries.flatMap(([article, name, tags]) => {
        const found = article.match(/aria-label="(?:Skills|Technologies used)"/g)?.length ?? 0;
        const expected = tags.length > 0 ? 1 : 0;
        return found === expected
          ? []
          : `${name} has ${found} tag lists, expected ${expected}`;
      });
      if (wrong.length > 0) return wrong.join("; ");
    },
  ],
  [
    "tag separators keep the dot on the tag's line",
    () => {
      const tagLists = {
        Skills: RESUME_DATA.work.map(({ badges }) => badges),
        "Technologies used": RESUME_DATA.projects.map(({ techStack }) => techStack),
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
    "the text starts with the name in bold",
    () => {
      const first = styledText.split("\n").find((line) => line.trim());
      if (!first?.startsWith("  \x1b[1m")) return `starts with ${first}`;
      if (!text.trim().replace(/\s+/g, " ").startsWith(RESUME_DATA.name)) {
        return `the first words are not ${RESUME_DATA.name}`;
      }
    },
  ],
  [
    "the markdown starts with # and the name",
    () => {
      const first = unescape(markdown.split("\n")[0]);
      if (first !== `# ${RESUME_DATA.name}`) return `starts with "${first}"`;
    },
  ],
  [
    "the text and the markdown show every company, school, and project in order",
    () => {
      const problems = [];
      const words = text.replace(/\s+/g, " ");
      let at = 0;
      for (const name of entryNames) {
        const found = words.indexOf(name, at);
        if (found === -1) problems.push(`the text lacks ${name}`);
        else at = found + name.length;
      }
      const titles = [...markdown.matchAll(/^### (.*)$/gm)].map(([, title]) =>
        unescape(title.replace(/^\[(.*)\]\((?:<[^>]*>|[^)]*)\)$/, "$1"))
      );
      if (titles.join("\n") !== entryNames.join("\n")) {
        problems.push(`the markdown has ${titles.join(", ")}`);
      }
      if (problems.length > 0) return problems.join("; ");
    },
  ],
  [
    "the text and the markdown show every link in the data",
    () => {
      const { email, tel } = RESUME_DATA.contact;
      const words = text.split(/\s+/).filter((word) => {
        const host = word.split(/[/?#]/)[0];
        return host === host.toLowerCase();
      });
      const hrefs = [
        email && `mailto:${email}`,
        tel && `tel:${tel}`,
        ...dataLinks,
      ].filter(Boolean);
      const missing = [
        ...dataLinks
          .filter((href) => !words.some((word) => showsUrl(word, href)))
          .map((href) => `the text lacks ${href}`),
        ...[email, tel]
          .filter((value) => value && !words.includes(value))
          .map((value) => `the text lacks ${value}`),
        ...hrefs
          .filter(
            (href) =>
              !markdown.includes(`](${href})`) &&
              !markdown.includes(`](<${href}>)`)
          )
          .map((href) => `the markdown lacks ${href}`),
      ];
      if (missing.length > 0) return missing.join("; ");
    },
  ],
  [
    "no text line passes 80 columns, except a URL on its own",
    () => {
      const lines = text.split("\n");
      if (!lines.some((line) => line.trim())) return "the text is empty";
      const long = lines.filter(
        (line) =>
          [...line].length > 80 &&
          !dataLinks.some((href) => showsUrl(line.trim(), href))
      );
      if (long.length > 0) {
        return `${long.length} lines, the first is "${long[0].trim()}"`;
      }
    },
  ],
  [
    "llms.txt is the markdown with a paragraph on the other formats after the blockquote",
    () => {
      const lines = llms.split("\n");
      const [title, , quote, , formats] = lines;
      const problems = [];
      if (title !== markdown.split("\n")[0]) {
        problems.push(`starts with ${title}`);
      }
      if (unescape(quote ?? "") !== `> ${RESUME_DATA.about}`) {
        problems.push(`has ${quote} for the blockquote`);
      }
      for (const name of [
        `curl ${site}`,
        `${site}/index.md`,
        "Accept: text/markdown",
      ]) {
        if (!formats?.includes(`\`${name}\``)) {
          problems.push(`does not name ${name}`);
        }
      }
      if ([...lines.slice(0, 4), ...lines.slice(6)].join("\n") !== markdown) {
        problems.push("differs from the markdown outside that paragraph");
      }
      if (problems.length > 0) return problems.join("; ");
    },
  ],
  [
    "the page links its markdown version",
    () => {
      const href = html.match(
        /<link rel="alternate" type="text\/markdown" href="([^"]*)"/
      )?.[1];
      const expected = new URL("/index.md", site).href;
      if (href === undefined || new URL(href, site).href !== expected) {
        return `alternate is ${href}`;
      }
    },
  ],
  [
    "parseInline splits text into strings and links",
    () => {
      if (inline.error) return inline.error.message;
      const parts = inline.parseInline(
        "Read the [blog](https://example.com/a) and [docs](http://x.y/b)."
      );
      const expected = [
        "Read the ",
        { label: "blog", url: "https://example.com/a" },
        " and ",
        { label: "docs", url: "http://x.y/b" },
        ".",
      ];
      if (JSON.stringify(parts) !== JSON.stringify(expected)) {
        return `got ${JSON.stringify(parts)}`;
      }
    },
  ],
  [
    "parseInline leaves text without a valid http(s) link as one string",
    () => {
      if (inline.error) return inline.error.message;
      for (const text of [
        "plain text",
        "[x](javascript:alert(1))",
        "[x](not a url)",
        "[x] (https://a.b)",
      ]) {
        const parts = inline.parseInline(text);
        if (JSON.stringify(parts) !== JSON.stringify([text])) {
          return `${text} gave ${JSON.stringify(parts)}`;
        }
      }
    },
  ],
  [
    "the data exercises inline links, bold lead-ins and a multi-role entry",
    () => {
      const problems = [];
      if (inlineLinks().length === 0) problems.push("no inline link");
      if (!highlights().some(({ lead }) => lead)) problems.push("no lead-in");
      if (!RESUME_DATA.work.some((job) => job.roles.length > 1)) {
        problems.push("no multi-role entry");
      }
      if (problems.length > 0) return problems.join(", ");
    },
  ],
  [
    "no raw inline-link markup in the page",
    () => {
      const body = html.match(/<body\b.*<\/body>/s)?.[0] ?? html;
      const visible = body
        .replace(/<script\b.*?<\/script>/gs, "")
        .replace(/<[^>]+>/g, "");
      const raw = decode(visible).match(/\]\(https?:/g)?.length ?? 0;
      if (raw > 0) return `found ${raw}`;
    },
  ],
  [
    "inline links render as anchors in the page, the markdown and the text",
    () => {
      const words = text.replace(/\s+/g, " ");
      const plainMarkdown = unescape(markdown);
      const problems = inlineLinks().flatMap(({ label, url }) => {
        const anchors = [
          ...html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/gs),
        ].filter(
          ([, href, inner]) =>
            decode(href) === url &&
            decode(inner.replace(/<[^>]+>/g, "")).trim().startsWith(label)
        );
        return [
          ...(anchors.length ? [] : [`page lacks ${label} -> ${url}`]),
          ...(plainMarkdown.includes(`[${label}](${url})`)
            ? []
            : [`markdown lacks [${label}](${url})`]),
          ...(new RegExp(
            `${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\[(\\d+)\\]`
          ).test(words) &&
          text.split(/\s+/).some((word) => showsUrl(word, url))
            ? []
            : [`text lacks ${label}[n] with ${url} on its own`]),
        ];
      });
      if (problems.length > 0) return problems.join("; ");
    },
  ],
  [
    "highlight lead-ins render in bold",
    () => {
      const missing = highlights()
        .filter(({ lead }) => lead)
        .filter(({ lead }) => {
          const strongs = [
            ...html.matchAll(/<strong\b[^>]*>(.*?)<\/strong>/gs),
          ].map(([, inner]) => decode(inner));
          return !strongs.includes(lead);
        })
        .map(({ lead }) => lead);
      if (missing.length > 0) return `missing ${missing.join(", ")}`;
    },
  ],
  [
    "multi-role entries show every role",
    () => {
      const wrong = articles("work").flatMap((article, index) => {
        const { company, roles } = RESUME_DATA.work[index];
        const found = article.match(/<h4[\s>]/g)?.length ?? 0;
        return found === roles.length
          ? []
          : `${company} shows ${found} roles, expected ${roles.length}`;
      });
      if (wrong.length > 0) return wrong.join("; ");
    },
  ],
  [
    "the Writing section lists every post with its publisher and date",
    () => {
      const problems = articles("blog").flatMap((article, index) => {
        const { title, publisher, date } = RESUME_DATA.blog[index];
        const shown = decode(article.replace(/<[^>]+>/g, " ")).replace(
          /\s+/g,
          " "
        );
        return [title, publisher, date]
          .filter((value) => !shown.includes(value))
          .map((value) => `"${title}" lacks ${value}`);
      });
      if (problems.length > 0) return problems.join("; ");
    },
  ],
  [
    "skills list every group with its items in the page, the text and the markdown",
    () => {
      const section = sections.get(SECTION_TITLES.skills) ?? "";
      const page = decode(
        section.replace(/<\/?span\b[^>]*>/g, "").replace(/<[^>]+>/g, " ")
      ).replace(/\s+/g, " ");
      const words = text.replace(/\s+/g, " ");
      const plainMarkdown = unescape(markdown);
      const problems = RESUME_DATA.skills.flatMap(({ name, items }) => {
        const list = items.join(", ");
        return [
          ...(/<dl\b/.test(section) && page.includes(name) && page.includes(list)
            ? []
            : [`page lacks ${name}: ${list}`]),
          ...(plainMarkdown.includes(`- **${name}:** ${list}`)
            ? []
            : [`markdown lacks ${name}`]),
          ...(words.includes(name) && words.includes(list)
            ? []
            : [`text lacks ${name}`]),
        ];
      });
      if (problems.length > 0) return problems.join("; ");
    },
  ],
  [
    "no phone number in any output",
    () => {
      const outputs = {
        page: html,
        text,
        markdown,
        llms,
        "robots.txt": read("/robots.txt"),
        "sitemap.xml": read("/sitemap.xml"),
      };
      // tel: links and "+<country code> …" numbers.
      const phone = /tel:|\+\d[\d ()-]{7,}\d/;
      const found = Object.entries(outputs)
        .map(([name, output]) => [
          name,
          output
            .replace(/<(script|style)\b.*?<\/\1>/gs, "")
            .replace(/<[^>]+>/g, " ")
            .match(phone)?.[0],
        ])
        .filter(([, match]) => match)
        .map(([name, match]) => `${name}: ${match}`);
      const jsonLd = jsonLdScripts.join("\n");
      if (/"telephone"/.test(jsonLd)) found.push("JSON-LD: telephone");
      if (RESUME_DATA.contact.tel !== undefined) found.push("data: contact.tel");
      if (found.length > 0) return found.join("; ");
    },
  ],
  [
    "no template leftovers in the source or the outputs",
    () => {
      const leftover = /jarocki|bartosz|wroc[lł]aw|clevertech|motionapp|film\.io|parabol|evercast|fixture/i;
      const found = [
        ...sources.map(([file, source]) => [`src/${file}`, source]),
        ["page", html],
        ["text", text],
        ["markdown", markdown],
      ]
        .map(([name, content]) => [name, content.match(leftover)?.[0]])
        .filter(([, match]) => match)
        .map(([name, match]) => `${name}: ${match}`);
      if (found.length > 0) return found.join("; ");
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
        Buffer.concat(chunks.filter(({ type }) => type === "IDAT").map(({ data }) => data))
      );
      // Row 0, pixel 0: every PNG filter leaves the first pixel of the first row as is.
      if (pixels[4] !== 0) return `top-left corner alpha is ${pixels[4]}, not transparent`;
      const circle = html.match(
        /<div class="([^"]*)"><img\b[^>]*alt="[^"]*profile picture"/
      )?.[1];
      if (!circle) return "the photo has no wrapper";
      const tokens = new Set(circle.split(/\s+/));
      const missing = ["size-32", "rounded-full", "overflow-hidden", "bg-muted"].filter(
        (token) => !tokens.has(token)
      );
      if (missing.length > 0) return `the circle lacks ${missing.join(", ")}`;
    },
  ],
  [
    "the photo is served sharp on high-density screens",
    () => {
      const img = html.match(/<img\b[^>]*alt="[^"]*profile picture"[^>]*>/)?.[0] ?? "";
      const srcset = decode(img.match(/srcSet="([^"]*)"/)?.[1] ?? "");
      const candidates = srcset.split(", ").filter(Boolean);
      const widths = candidates.map((candidate) => Number(candidate.match(/[?&]w=(\d+)/)?.[1] ?? 0));
      const problems = [];
      if (!candidates.every((candidate) => /[?&]q=90\b/.test(candidate))) problems.push("quality is not 90");
      const shown = Number(img.match(/\bwidth="(\d+)"/)?.[1] ?? 0);
      if (!widths.some((width) => width >= 3 * shown)) {
        problems.push(`largest size is ${Math.max(0, ...widths)}px, under 3x of ${shown}`);
      }
      if (problems.length > 0) return problems.join("; ");
    },
  ],
  [
    "og:site_name is the name",
    () => {
      if (decode(meta("og:site_name") ?? "") !== RESUME_DATA.name) {
        return `og:site_name is ${meta("og:site_name")}`;
      }
    },
  ],
  [
    "the package is this site and ships no analytics",
    () => {
      const pkg = JSON.parse(
        readFileSync(new URL("../package.json", import.meta.url), "utf8")
      );
      const problems = [];
      if (pkg.name !== "pranshtiwari.com") problems.push(`name is ${pkg.name}`);
      if (pkg.dependencies["@vercel/analytics"]) {
        problems.push("depends on @vercel/analytics");
      }
      if (problems.length > 0) return problems.join("; ");
    },
  ],
  [
    "the icons are this site's, not the template's",
    () => {
      const template = new Set([
        "72de8986354f5c948b29b7259aa1e1b5e8305a10f6b4de2f6b06376bf2e05051",
        "fc2fb117f1d2a28f928da17d09d3cb5ceb165b06b64806bad1d293298e1840c7",
      ]);
      const found = ["favicon.ico", "apple-icon.png", "icon.png"]
        .map((file) => new URL(`../src/app/${file}`, import.meta.url))
        .filter((url) => existsSync(url))
        .filter((url) =>
          template.has(
            createHash("sha256").update(readFileSync(url)).digest("hex")
          )
        )
        .map((url) => url.pathname.split("/").at(-1));
      if (found.length > 0) return `template icons: ${found.join(", ")}`;
      if (!/<link rel="icon"/.test(html)) return "no icon link";
      if (!/<link rel="apple-touch-icon"/.test(html)) return "no apple-touch-icon";
    },
  ],
  [
    "the README describes this site and credits the template",
    () => {
      const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
      const problems = [];
      if (!readme.startsWith("# pranshtiwari.com")) problems.push("title");
      if (!readme.includes("https://github.com/BartoszJarocki/cv")) {
        problems.push("no template credit");
      }
      if (/\+48|cv\.jarocki\.me|Wroc[lł]aw/.test(readme)) {
        problems.push("template README content");
      }
      if (problems.length > 0) return problems.join("; ");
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
      if (plain.length > 0) return `${plain.length} without font-sans: ${[...new Set(plain)].join(", ")}`;
      if (/font-pixel|geist-pixel/i.test(html)) return "pixel font still referenced";
    },
  ],
  [
    "date ranges use an en dash in the page, the text and the markdown",
    () => {
      const problems = [];
      if (/\b(?:\d{4}|[A-Z][a-z]{2} \d{4}) - (?:Present|\d{4}|[A-Z][a-z]{2} \d{4})\b/.test(decode(html.replace(/<[^>]+>/g, "")))) {
        problems.push("page has a hyphen range");
      }
      for (const [name, output] of [["text", text], ["markdown", markdown]]) {
        if (/\d{4} - (?:Present|[A-Z\d])/.test(output)) problems.push(`${name} has a hyphen range`);
        if (!/\d{4} – (?:Present|[A-Z\d])/.test(output)) problems.push(`${name} has no en-dash range`);
      }
      if (problems.length > 0) return problems.join("; ");
    },
  ],
  [
    "no content starts invisible behind an entrance animation",
    () => {
      const css = sources
        .filter(([file]) => file.endsWith(".css"))
        .map(([, source]) => source)
        .join("\n");
      const hidden = [...css.matchAll(/@keyframes\s+([\w-]+)\s*{\s*from\s*{[^}]*opacity:\s*0[;\s]/g)];
      const used = hidden.filter(([, name]) => new RegExp(`animation:[^;]*\\b${name}\\b`).test(css));
      if (used.length > 0) return `keyframes ${used.map(([, name]) => name).join(", ")} start at opacity 0`;
      if (/animate-fade-in/.test(html)) return "page uses animate-fade-in";
    },
  ],
  [
    "companies and schools without a link show their name without an anchor",
    () => {
      const unlinked = [
        ...RESUME_DATA.work.map((job, index) => [job.company, job.link, articles("work")[index]]),
        ...RESUME_DATA.education.map((school, index) => [school.school, school.link, articles("education")[index]]),
      ].filter(([, link]) => !link);
      if (unlinked.length === 0) return "no unlinked entry to check";
      const wrong = unlinked
        .filter(([name, , article]) => {
          const heading = article?.match(/<h3\b.*?<\/h3>/s)?.[0] ?? "";
          return /<a\b/.test(heading) || !decode(heading).includes(name);
        })
        .map(([name]) => name);
      if (wrong.length > 0) return `wrong heading for ${wrong.join(", ")}`;
    },
  ],
  [
    "no tracked file holds a long digit run, such as a phone number",
    () => {
      // Public IDs that are allowed to appear; anything else with 8+ digits
      // (spaces and dashes allowed between them) fails, so a phone number
      // can't slip into the public repo through docs, tests or comments.
      const allowed = new Set(["7482705488065794048"]);
      let tracked;
      try {
        tracked = execFileSync("git", ["ls-files"], {
          encoding: "utf8",
          stdio: ["ignore", "pipe", "ignore"],
        });
      } catch {
        // Vercel builds may have no git history; GitHub CI runs this check.
        return { skip: "not a git checkout" };
      }
      const files = tracked
        .split("\n")
        .filter(
          (file) =>
            file &&
            !/(^|\/)pnpm-lock\.yaml$|^src\/components\/icons\/|\.(png|jpe?g|ico|webp|woff2?)$/.test(
              file
            )
        );
      const found = files.flatMap((file) => {
        const content = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
        return [...content.matchAll(/\d(?:[ -]?\d){7,}/g)]
          .map(([match]) => match.replace(/\D/g, ""))
          .filter((digits) => !allowed.has(digits) && !/^(\d)\1+$/.test(digits))
          .map((digits) => `${file}: ${digits.slice(0, 2)}…(${digits.length} digits)`);
      });
      if (found.length > 0) return found.join("; ");
    },
  ],
  [
    "no experience point links to a post the Writing section lists",
    () => {
      const posts = new Set(RESUME_DATA.blog.map(({ url }) => url));
      const repeated = inlineLinks().filter(({ url }) => posts.has(url));
      if (repeated.length > 0) {
        return repeated.map(({ url }) => url).join(", ");
      }
    },
  ],
  [
    "every company links to its LinkedIn page",
    () => {
      const problems = articles("work").flatMap((article, index) => {
        const { company, link } = RESUME_DATA.work[index];
        if (!/^https:\/\/www\.linkedin\.com\/company\/[a-z0-9-]+\/$/.test(link ?? "")) {
          return `${company}: ${link ?? "no link"}`;
        }
        const label = `aria-label="${company} on LinkedIn"`;
        return article.includes(label) ? [] : `${company}: no ${label}`;
      });
      if (problems.length > 0) return problems.join("; ");
    },
  ],
  [
    "JSON-LD gives the employer's LinkedIn page as sameAs, not as its website",
    () => {
      const person = jsonLdScripts
        .map((json) => JSON.parse(json))
        .map((data) => data.mainEntity ?? data)
        .find((node) => node["@type"] === "Person");
      const employer = person?.worksFor;
      if (!employer) return "no worksFor";
      if (employer.url !== undefined) return `url is ${employer.url}`;
      const current = RESUME_DATA.work.find(({ roles }) =>
        roles.some(({ end }) => end === null)
      );
      if (employer.sameAs !== current?.link) {
        return `sameAs is ${employer.sameAs}, expected ${current?.link}`;
      }
    },
  ],
  [
    "the device theme applies until the visitor picks one",
    () => {
      const head = html.slice(0, html.indexOf("<body"));
      if (/<html\b[^>]*data-theme/.test(html)) return "<html> ships a data-theme";
      const scripts = [...head.matchAll(/<script\b[^>]*>(.*?)<\/script>/gs)].map(
        ([, code]) => code
      );
      if (!scripts.some((code) => /localStorage\.getItem\("theme"\)/.test(code) && /dataset\.theme/.test(code))) {
        return "no <head> script applies the saved theme before the page paints";
      }
    },
  ],
  [
    "dark styles apply on screen only, from the device setting or the visitor's choice",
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
        blocks.push({ query: match[1].replace(/\s+/g, ""), body: css.slice(match.index, end), start: match.index, end });
      }
      const screen = blocks.filter(({ query }) => query.startsWith("screen"));
      const problems = [];
      if (!screen.some(({ query, body }) => query.includes("prefers-color-scheme:dark") && /:root:not\(\[data-theme=["']?light["']?\]\)/.test(body))) {
        problems.push("no device-dark rule that yields to a light choice");
      }
      if (!screen.some(({ body }) => /:root\[data-theme=["']?dark["']?\]/.test(body))) {
        problems.push("no rule for a dark choice");
      }
      const outside = [...css.matchAll(/data-theme/g)].filter(
        ({ index }) => !screen.some(({ start, end }) => index > start && index < end)
      );
      if (outside.length > 0) problems.push(`${outside.length} theme rules outside @media screen`);
      if (problems.length > 0) return problems.join("; ");
    },
  ],
  [
    "the header has a dark-mode switch that doesn't print",
    () => {
      const header = html.match(/<header\b.*?<\/header>/s)?.[0] ?? "";
      const button = header.match(/<button\b[^>]*aria-label="Dark mode"[^>]*>/)?.[0];
      if (!button) return 'no "Dark mode" button in the header';
      if (!/type="button"/.test(button)) return "the button has no type";
      if (!/\bprint:hidden\b/.test(button)) return "the button prints";
    },
  ],
  [
    "on screen, body text is 13px or larger and section headings 20px",
    () => {
      const PX = { xs: 12, sm: 14, base: 16, lg: 18, xl: 20 };
      const screenSizes = (fragment) =>
        [...fragment.matchAll(/class="([^"]*)"/g)].flatMap(([, classes]) =>
          classes
            .split(/\s+/)
            .map((token) => token.match(/^text-(?:(xs|sm|base|lg|xl)|\[(\d+)px\])$/))
            .filter(Boolean)
            .map(([token, named, px]) => [token, named ? PX[named] : Number(px)])
        );
      const problems = [];
      for (const key of ["summary", "work", "blog", "education"]) {
        const small = screenSizes(sections.get(SECTION_TITLES[key]) ?? "")
          .filter(([, px]) => px < 13)
          .map(([token]) => token);
        if (small.length > 0) problems.push(`${SECTION_TITLES[key]}: ${[...new Set(small)].join(", ")}`);
      }
      const headings = [...html.matchAll(/<h2\b[^>]*>/g)].map(([tag]) => tag);
      const small = headings.filter((tag) => !screenSizes(tag).some(([, px]) => px >= 20));
      if (small.length > 0) problems.push(`${small.length} section headings under 20px`);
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
      const list = sections.get(SECTION_TITLES.skills)?.match(/<dl\b.*?<\/dl>/s)?.[0];
      if (!list) return "no skills list";
      const problems = [];
      if (!/<dl\b[^>]*\bsm:grid-cols-\[max-content_1fr\]/.test(list)) {
        problems.push("label column doesn't fit its longest label");
      }
      const wrapping = [...list.matchAll(/<dt\b([^>]*)>(.*?)<\/dt>/gs)]
        .filter(([, attributes]) => !/\bwhitespace-nowrap\b/.test(attributes))
        .map(([, , name]) => decode(name));
      if (wrapping.length > 0) problems.push(`labels can wrap: ${wrapping.join(", ")}`);
      const split = [...list.matchAll(/<dd\b[^>]*>(.*?)<\/dd>/gs)].flatMap(([, values]) =>
        [...values.replace(/<span class="whitespace-nowrap">[^<]*<\/span>/g, "").matchAll(/[\w.]+-[\w.]+/g)].map(
          ([word]) => word
        )
      );
      if (split.length > 0) problems.push(`can split at the hyphen: ${split.join(", ")}`);
      if (problems.length > 0) return problems.join("; ");
    },
  ],
  [
    "each role names its team beside the title, and the page title uses the title alone",
    () => {
      const problems = [];
      const page = decode(
        html.replace(/<\/?span\b[^>]*>/g, "").replace(/<[^>]+>/g, " ")
      ).replace(/\s+/g, " ");
      const words = text.replace(/\s+/g, " ");
      const plainMarkdown = unescape(markdown);
      for (const { title, team } of roles()) {
        if (title.includes(" · ")) problems.push(`"${title}" holds a team`);
        if (!team) continue;
        const shown = `${title} · ${team}`;
        if (!page.includes(shown)) problems.push(`page lacks "${shown}"`);
        if (!plainMarkdown.includes(shown)) problems.push(`markdown lacks "${shown}"`);
        if (!words.includes(shown)) problems.push(`text lacks "${shown}"`);
      }
      const current = roles().find(({ end }) => end === null);
      const pageTitle = decode(html.match(/<title>(.*?)<\/title>/)?.[1] ?? "");
      if (current?.team && pageTitle.includes(current.team)) {
        problems.push(`page title "${pageTitle}" names the team`);
      }
      if (problems.length > 0) return problems.join("; ");
    },
  ],
  [
    "the name and headings use Inter, and Geist Sans is gone",
    () => {
      const css = stylesheets.join("\n");
      const problems = [];
      if (!/@font-face\{[^}]*font-family:\s*["']?Inter["']?[;,]/.test(css)) problems.push("no Inter @font-face");
      if (!/\.font-sans\{font-family:var\(--font-inter\)/.test(css)) problems.push(".font-sans doesn't use --font-inter");
      if (/--font-geist-sans/.test(css + html)) problems.push("Geist Sans is still loaded");
      if (!/<h1\b[^>]*class="[^"]*\bfont-sans\b/.test(html)) problems.push("the name isn't font-sans");
      if (problems.length > 0) return problems.join("; ");
    },
  ],
];

let failures = 0;
for (const [name, check] of checks) {
  let problem;
  try {
    problem = check();
  } catch (error) {
    problem = error.message;
  }
  if (problem?.skip) {
    console.log(`skip ${name}: ${problem.skip}`);
    continue;
  }
  if (problem) failures++;
  console.log(problem ? `FAIL ${name}: ${problem}` : `ok   ${name}`);
}
process.exitCode = failures ? 1 : 0;
