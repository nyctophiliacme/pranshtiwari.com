// The plain-text and markdown versions, and the inline-link parser they share.
import {
  dataLinks,
  llms,
  markdown,
  parseInline,
  RESUME_DATA,
  showsUrl,
  site,
  styledText,
  text,
  unescapeMarkdown,
} from "../site.mjs";

export default [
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
      const first = unescapeMarkdown(markdown.split("\n")[0]);
      if (first !== `# ${RESUME_DATA.name}`) return `starts with "${first}"`;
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
      if (unescapeMarkdown(quote ?? "") !== `> ${RESUME_DATA.about}`) {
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
    "parseInline splits text into strings and links",
    () => {
      const parts = parseInline(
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
      for (const text of [
        "plain text",
        "[x](javascript:alert(1))",
        "[x](not a url)",
        "[x] (https://a.b)",
      ]) {
        const parts = parseInline(text);
        if (JSON.stringify(parts) !== JSON.stringify([text])) {
          return `${text} gave ${JSON.stringify(parts)}`;
        }
      }
    },
  ],
];
