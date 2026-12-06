export type InlinePart = string | { label: string; url: string };

const LINK = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;

/** Splits `text` on `[label](https://url)` links; anything else stays text. */
export function parseInline(text: string): InlinePart[] {
  const parts: InlinePart[] = [];
  let at = 0;
  for (const match of text.matchAll(LINK)) {
    const [whole, label, url] = match;
    if (match.index > at) parts.push(text.slice(at, match.index));
    parts.push({ label, url });
    at = match.index + whole.length;
  }
  if (at < text.length) parts.push(text.slice(at));
  return parts;
}
