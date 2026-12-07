// The page: HTML structure, metadata, structured data and accessibility.
import {
  articles,
  decode,
  hrefs,
  html,
  isSiteUrl,
  jsonLdScripts,
  meta,
  RESUME_DATA,
  read,
  roles,
  site,
} from "../site.mjs";

export default [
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
    "og:site_name is the name",
    () => {
      if (decode(meta("og:site_name") ?? "") !== RESUME_DATA.name) {
        return `og:site_name is ${meta("og:site_name")}`;
      }
    },
  ],
  [
    "companies and schools without a link show their name without an anchor",
    () => {
      const unlinked = [
        ...RESUME_DATA.work.map((job, index) => [
          job.company,
          job.link,
          articles("work")[index],
        ]),
        ...RESUME_DATA.education.map((school, index) => [
          school.school,
          school.link,
          articles("education")[index],
        ]),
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
];
