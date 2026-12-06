import { parseInline } from "@/lib/inline";

interface InlineTextProps {
  text: string;
}

/** Renders `[label](https://url)` links in `text` as anchors. */
export function InlineText({ text }: InlineTextProps) {
  return parseInline(text).map((part, index) =>
    typeof part === "string" ? (
      part
    ) : (
      <a
        // biome-ignore lint/suspicious/noArrayIndexKey: parts never reorder
        key={index}
        className="font-medium text-foreground underline decoration-muted-foreground/50 underline-offset-2 hover:decoration-foreground"
        href={part.url}
        target="_blank"
        rel="noopener noreferrer"
      >
        {part.label}
      </a>
    )
  );
}
