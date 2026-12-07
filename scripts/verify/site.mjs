// Builds the shared context every check reads: the resume data, loaded
// straight from src/, and what the built site serves, fetched from
// `next start`. Run `pnpm build` first.
import { spawn } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import module, { createRequire } from "node:module";
import { createServer } from "node:net";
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
  "../../src/data/resume-data.ts"
);
const { parseInline } = await import("../../src/lib/inline.ts");

const roles = () => RESUME_DATA.work.flatMap((job) => job.roles);
const highlights = () => [
  ...roles().flatMap((role) => role.highlights),
  ...RESUME_DATA.education.flatMap((school) => school.highlights),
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
// Fetched as bytes; a missing one is null, so its check can say so.
const IMAGES = ["/photo.png"];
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
    for (const route of IMAGES) {
      const response = await get(route);
      pages[route] =
        response.status === 200
          ? Buffer.from(await response.arrayBuffer())
          : null;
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
const repoFile = (path) => new URL(`../../${path}`, import.meta.url);
const avatarBytes = () => {
  const file = ["avatar.png", "avatar.jpg"].find((name) =>
    existsSync(repoFile(`src/data/${name}`))
  );
  return readFileSync(repoFile(`src/data/${file}`));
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
const sources = readdirSync(repoFile("src"), {
  recursive: true,
})
  .filter((file) => /\.(tsx?|css)$/.test(file))
  .map((file) => [file, readFileSync(repoFile(`src/${file}`), "utf8")]);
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
// biome-ignore lint/suspicious/noControlCharactersInRegex: ANSI escape codes
const text = styledText.replace(/\x1b\[[0-9;]*m/g, "");
const markdown = read("/index.md");
const llms = read("/llms.txt");
const unescapeMarkdown = (md) => md.replace(/\\([!-/:-@[-`{-~])/g, "$1");
const site = new URL(RESUME_DATA.siteUrl).origin;

// biome-ignore lint/suspicious/noControlCharactersInRegex: ANSI escape codes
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
    [...markdown.matchAll(/^## (.*)$/gm)].map(([, title]) =>
      unescapeMarkdown(title)
    ),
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
  ...RESUME_DATA.blog.map(({ url }) => url),
  ...RESUME_DATA.education.map(({ link }) => link),
  ...inlineLinks().map(({ url }) => url),
].filter(Boolean);

export {
  RESUME_DATA,
  SECTION_TITLES,
  parseInline,
  roles,
  highlights,
  inlineLinks,
  read,
  avatarBytes,
  pngChunks,
  stylesheets,
  html,
  sources,
  jsonLdScripts,
  decode,
  meta,
  isSiteUrl,
  hrefs,
  showsUrl,
  sections,
  hasData,
  articles,
  styledText,
  text,
  markdown,
  llms,
  unescapeMarkdown,
  site,
  sectionHeadings,
  showing,
  entryNames,
  dataLinks,
  repoFile,
};
