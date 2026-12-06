import type { Block, Entry, EntryRole, Inline } from "@/lib/document";

export function renderMarkdown(blocks: Block[]): string {
  return `${blocks.map(markdown).join("\n\n")}\n`;
}

function markdown(part: Block): string {
  switch (part.kind) {
    case "title":
      return `# ${escapeText(part.name)}\n\n> ${line(part.tagline)}`;
    case "rows":
      return part.rows
        .map(
          ({ label, text, link }) =>
            `- ${line(label)}: ${anchor(escapeText(text), link.href)}`
        )
        .join("\n");
    case "heading":
      return `## ${escapeText(part.text)}`;
    case "paragraph":
      return inlines(part.inlines);
    case "entry":
      return entry(part);
    case "tags":
      return line(part.tags.join(" · "));
    case "groups":
      return part.groups
        .map(
          ({ name, items }) =>
            `- **${escapeText(name)}:** ${escapeText(items.join(", "))}`
        )
        .join("\n");
  }
}

function entry({ name, link, dates, roles, tags }: Entry): string {
  const heading = link ? anchor(escapeText(name), link.href) : escapeText(name);
  const [only] = roles;
  const body =
    roles.length === 1
      ? [
          line([only.title, dates].filter(Boolean).join(" · ")),
          ...details(only),
        ]
      : [
          dates && line(dates),
          ...roles.flatMap((role) => [
            [role.title && `**${escapeText(role.title)}**`, role.dates]
              .filter(Boolean)
              .join(" · "),
            ...details(role),
          ]),
        ];
  return [`### ${heading}`, ...body, line(tags.join(" · "))]
    .filter(Boolean)
    .join("\n\n");
}

function details({ description, highlights }: EntryRole): string[] {
  return [
    description ? inlines(description) : "",
    highlights.map((item) => `- ${inlines(item)}`).join("\n"),
  ];
}

function inlines(values: Inline[]): string {
  return startLine(values.map(inline).join(""));
}

function inline(value: Inline): string {
  if (typeof value === "string") return escapeText(value);
  if ("code" in value) return `\`${value.code}\``;
  if ("strong" in value) return `**${escapeText(value.strong)}**`;
  return anchor(escapeText(value.label), value.link.href);
}

function anchor(text: string, href: string): string {
  return `[${text}](${/[\s()]/.test(href) ? `<${href}>` : href})`;
}

function escapeText(text: string): string {
  return text
    .replace(/[ \t\r\n]+/g, " ")
    .replace(/[\\`*_[\]<]/g, "\\$&")
    .replace(/&(?=#?\w+;)/g, "\\&")
    .replace(/ (#+) *$/, " \\$1");
}

function startLine(text: string): string {
  return text.replace(/^[#>+-]/, "\\$&").replace(/^(\d+)([.)])/, "$1\\$2");
}

function line(text: string): string {
  return startLine(escapeText(text));
}
