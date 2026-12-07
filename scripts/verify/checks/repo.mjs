// Privacy and repo hygiene: no phone number, no template leftovers, honest package and docs.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import {
  html,
  jsonLdScripts,
  llms,
  markdown,
  RESUME_DATA,
  read,
  repoFile,
  sources,
  text,
} from "../site.mjs";

export default [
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
      if (RESUME_DATA.contact.tel !== undefined)
        found.push("data: contact.tel");
      if (found.length > 0) return found.join("; ");
    },
  ],
  [
    "no template leftovers in the source or the outputs",
    () => {
      const leftover =
        /jarocki|bartosz|wroc[lł]aw|clevertech|motionapp|film\.io|parabol|evercast|fixture/i;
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
    "the package is this site and ships no analytics",
    () => {
      const pkg = JSON.parse(readFileSync(repoFile("package.json"), "utf8"));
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
        .map((file) => repoFile(`src/app/${file}`))
        .filter((url) => existsSync(url))
        .filter((url) =>
          template.has(
            createHash("sha256").update(readFileSync(url)).digest("hex")
          )
        )
        .map((url) => url.pathname.split("/").at(-1));
      if (found.length > 0) return `template icons: ${found.join(", ")}`;
      if (!/<link rel="icon"/.test(html)) return "no icon link";
      if (!/<link rel="apple-touch-icon"/.test(html))
        return "no apple-touch-icon";
    },
  ],
  [
    "the README describes this site and credits the template",
    () => {
      const readme = readFileSync(repoFile("README.md"), "utf8");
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
        const content = readFileSync(repoFile(file), "utf8");
        return [...content.matchAll(/\d(?:[ -]?\d){7,}/g)]
          .map(([match]) => match.replace(/\D/g, ""))
          .filter((digits) => !allowed.has(digits) && !/^(\d)\1+$/.test(digits))
          .map(
            (digits) =>
              `${file}: ${digits.slice(0, 2)}…(${digits.length} digits)`
          );
      });
      if (found.length > 0) return found.join("; ");
    },
  ],
  [
    "CLAUDE.md points to AGENTS.md, and every file and pnpm script the docs name exists",
    () => {
      // Bare names such as `header.tsx` must match a file somewhere in the repo.
      const names = new Set([
        ...readdirSync(repoFile(".")),
        ...["src", "scripts", ".github"].flatMap((dir) =>
          readdirSync(repoFile(dir), { recursive: true }).map((path) =>
            path.split("/").at(-1)
          )
        ),
      ]);
      const docs = ["README.md", "AGENTS.md", "CLAUDE.md"];
      const missing = docs.filter((doc) => !existsSync(repoFile(doc)));
      if (missing.length > 0) return `missing ${missing.join(", ")}`;
      const [readme, agents, claude] = docs.map((doc) =>
        readFileSync(repoFile(doc), "utf8")
      );
      if (!claude.includes("@AGENTS.md")) {
        return "CLAUDE.md does not import AGENTS.md";
      }
      const scripts = JSON.parse(
        readFileSync(repoFile("package.json"), "utf8")
      ).scripts;
      const builtIn = new Set(["install", "add", "remove", "exec", "dlx"]);
      const problems = [];
      for (const [doc, content] of [
        ["README.md", readme],
        ["AGENTS.md", agents],
      ]) {
        // Repo paths anywhere (code spans and the diagram), bare file names in
        // code spans, and link targets in the prose.
        const prose = content
          .replace(/```[\s\S]*?```/g, "")
          .replace(/`[^`\n]*`/g, "");
        const paths = [
          ...content.matchAll(
            /(?<![\w/@.-])((?:src|scripts|\.github|public)\/[\w./[\]-]*)/g
          ),
          ...prose.matchAll(/\]\(((?!https?:|#)[^)\s]+)\)/g),
        ].map(([, path]) => path.replace(/\.$/, ""));
        for (const path of new Set(paths)) {
          if (!existsSync(repoFile(path))) problems.push(`${doc}: ${path}`);
        }
        const files = content.matchAll(
          /`([\w.-]+\.(?:tsx?|mjs|js|json|css|md|ya?ml|png))`/g
        );
        for (const [, file] of files) {
          if (!names.has(file)) problems.push(`${doc}: ${file}`);
        }
        for (const [, script] of content.matchAll(/\bpnpm ([a-z][\w:-]*)/g)) {
          if (!builtIn.has(script) && !(script in scripts)) {
            problems.push(`${doc}: pnpm ${script}`);
          }
        }
      }
      if (problems.length > 0) return `not found: ${problems.join(", ")}`;
    },
  ],
];
