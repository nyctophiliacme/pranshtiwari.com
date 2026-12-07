// Content: everything in src/data shows up, in order, in the page, the text and the markdown.
import {
  articles,
  dataLinks,
  decode,
  entryNames,
  hasData,
  highlights,
  hrefs,
  html,
  inlineLinks,
  markdown,
  RESUME_DATA,
  roles,
  SECTION_TITLES,
  sectionHeadings,
  sections,
  showing,
  showsUrl,
  text,
  unescapeMarkdown,
} from "../site.mjs";

export default [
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
        const found =
          article.match(/aria-label="(?:Skills|Technologies used)"/g)?.length ??
          0;
        const expected = tags.length > 0 ? 1 : 0;
        return found === expected
          ? []
          : `${name} has ${found} tag lists, expected ${expected}`;
      });
      if (wrong.length > 0) return wrong.join("; ");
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
        unescapeMarkdown(title.replace(/^\[(.*)\]\((?:<[^>]*>|[^)]*)\)$/, "$1"))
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
      const plainMarkdown = unescapeMarkdown(markdown);
      const problems = inlineLinks().flatMap(({ label, url }) => {
        const anchors = [
          ...html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/gs),
        ].filter(
          ([, href, inner]) =>
            decode(href) === url &&
            decode(inner.replace(/<[^>]+>/g, ""))
              .trim()
              .startsWith(label)
        );
        return [
          ...(anchors.length ? [] : [`page lacks ${label} -> ${url}`]),
          ...(plainMarkdown.includes(`[${label}](${url})`)
            ? []
            : [`markdown lacks [${label}](${url})`]),
          ...(new RegExp(
            `${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\[(\\d+)\\]`
          ).test(words) && text.split(/\s+/).some((word) => showsUrl(word, url))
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
      const plainMarkdown = unescapeMarkdown(markdown);
      const problems = RESUME_DATA.skills.flatMap(({ name, items }) => {
        const list = items.join(", ");
        return [
          ...(/<dl\b/.test(section) &&
          page.includes(name) &&
          page.includes(list)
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
    "date ranges use an en dash in the page, the text and the markdown",
    () => {
      const problems = [];
      if (
        /\b(?:\d{4}|[A-Z][a-z]{2} \d{4}) - (?:Present|\d{4}|[A-Z][a-z]{2} \d{4})\b/.test(
          decode(html.replace(/<[^>]+>/g, ""))
        )
      ) {
        problems.push("page has a hyphen range");
      }
      for (const [name, output] of [
        ["text", text],
        ["markdown", markdown],
      ]) {
        if (/\d{4} - (?:Present|[A-Z\d])/.test(output))
          problems.push(`${name} has a hyphen range`);
        if (!/\d{4} – (?:Present|[A-Z\d])/.test(output))
          problems.push(`${name} has no en-dash range`);
      }
      if (problems.length > 0) return problems.join("; ");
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
        if (
          !/^https:\/\/www\.linkedin\.com\/company\/[a-z0-9-]+\/$/.test(
            link ?? ""
          )
        ) {
          return `${company}: ${link ?? "no link"}`;
        }
        const label = `aria-label="${company} on LinkedIn"`;
        return article.includes(label) ? [] : `${company}: no ${label}`;
      });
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
      const plainMarkdown = unescapeMarkdown(markdown);
      for (const { title, team } of roles()) {
        if (title.includes(" · ")) problems.push(`"${title}" holds a team`);
        if (!team) continue;
        const shown = `${title} · ${team}`;
        if (!page.includes(shown)) problems.push(`page lacks "${shown}"`);
        if (!plainMarkdown.includes(shown))
          problems.push(`markdown lacks "${shown}"`);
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
];
