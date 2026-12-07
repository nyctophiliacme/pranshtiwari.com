import { SECTION_TITLES } from "@/data/resume-data";
import { formatDateRange } from "@/lib/dates";
import { parseInline } from "@/lib/inline";
import {
  displayUrl,
  getContactLinks,
  getEmploymentRange,
  getSections,
  type SectionKey,
} from "@/lib/resume";
import type { Highlight, ResumeData } from "@/lib/types";

export interface Link {
  href: string;
  url: string;
}

export interface Row {
  label: string;
  text: string;
  link: Link;
}

export type Inline =
  | string
  | { code: string }
  | { strong: string }
  | { label: string; link: Link };

/** One role at an entry; `dates` is set only when the entry has several. */
export interface EntryRole {
  title?: string;
  dates?: string;
  description?: Inline[];
  highlights: Inline[][];
}

export interface Entry {
  name: string;
  link?: Link;
  dates?: string;
  roles: EntryRole[];
  tags: string[];
}

export type Block =
  | { kind: "title"; name: string; tagline: string }
  | { kind: "rows"; rows: Row[] }
  | { kind: "heading"; text: string }
  | { kind: "paragraph"; inlines: Inline[] }
  | ({ kind: "entry" } & Entry)
  | { kind: "tags"; tags: string[] }
  | { kind: "groups"; groups: { name: string; items: string[] }[] };

const web = (href: string): Link => ({ href, url: displayUrl(href) });

const rich = (text: string): Inline[] =>
  parseInline(text).map((part) =>
    typeof part === "string" ? part : { label: part.label, link: web(part.url) }
  );

const highlight = ({ lead, text }: Highlight): Inline[] =>
  lead ? [{ strong: lead }, " ", ...rich(text)] : rich(text);

const sections: Record<SectionKey, (data: ResumeData) => Block[]> = {
  summary: ({ summary }) => [{ kind: "paragraph", inlines: [summary] }],
  work: ({ work }) =>
    work.map((job) => {
      const range = getEmploymentRange(job);
      return {
        kind: "entry",
        name: job.company,
        link: job.link ? web(job.link) : undefined,
        dates: formatDateRange(range.start, range.end),
        roles: job.roles.map((role) => ({
          title: [role.title, role.team, role.location]
            .filter(Boolean)
            .join(" · "),
          dates:
            job.roles.length > 1
              ? formatDateRange(role.start, role.end)
              : undefined,
          description: role.description ? rich(role.description) : undefined,
          highlights: role.highlights.map(highlight),
        })),
        tags: job.badges,
      };
    }),
  blog: ({ blog }) =>
    blog.map((post) => ({
      kind: "entry",
      name: post.title,
      link: web(post.url),
      roles: [{ title: `${post.publisher} · ${post.date}`, highlights: [] }],
      tags: [],
    })),
  education: ({ education }) =>
    education.map((school) => ({
      kind: "entry",
      name: school.school,
      link: school.link ? web(school.link) : undefined,
      dates: [formatDateRange(school.start, school.end), school.note]
        .filter(Boolean)
        .join(" · "),
      roles: [
        {
          title: school.degree,
          highlights: school.highlights.map(highlight),
        },
      ],
      tags: [],
    })),
  skills: ({ skills }) => [{ kind: "groups", groups: skills }],
  projects: ({ projects }) =>
    projects.map((project) => ({
      kind: "entry",
      name: project.title,
      link: project.link ? web(project.link) : undefined,
      roles: [{ description: [project.description], highlights: [] }],
      tags: project.techStack,
    })),
};

const title = ({ name, about }: ResumeData): Block => ({
  kind: "title",
  name,
  tagline: about,
});

const body = (data: ResumeData): Block[] => [
  {
    kind: "rows",
    rows: [
      { label: "Location", text: data.location, link: web(data.locationLink) },
      ...getContactLinks(data).map(({ label, text, href }) => ({
        label,
        text,
        link: { href, url: text },
      })),
    ],
  },
  ...getSections(data).flatMap((key): Block[] => [
    { kind: "heading", text: SECTION_TITLES[key] },
    ...sections[key](data),
  ]),
];

export function resumeBlocks(data: ResumeData): Block[] {
  return [title(data), ...body(data)];
}

export function llmsBlocks(data: ResumeData): Block[] {
  const site = new URL(data.siteUrl).origin;
  return [
    title(data),
    {
      kind: "paragraph",
      inlines: [
        "This CV also comes as 80-column text from ",
        { code: `curl ${site}` },
        ", and as markdown from ",
        { code: `${site}/index.md` },
        " or from any request that sends ",
        { code: "Accept: text/markdown" },
        ".",
      ],
    },
    ...body(data),
  ];
}
