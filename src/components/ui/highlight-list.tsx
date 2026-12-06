import { InlineText } from "@/components/ui/inline-text";
import type { Highlight } from "@/lib/types";

interface HighlightListProps {
  highlights: readonly Highlight[];
}

export function HighlightList({ highlights }: HighlightListProps) {
  if (highlights.length === 0) return null;

  return (
    <ul className="mt-1.5 list-outside list-disc space-y-1 pl-4 marker:text-muted-foreground print:mt-0.5 print:space-y-0">
      {highlights.map(({ lead, text }) => (
        <li key={lead ?? text}>
          {lead && (
            <>
              <strong className="font-medium text-foreground">
                {lead}
              </strong>{" "}
            </>
          )}
          <InlineText text={text} />
        </li>
      ))}
    </ul>
  );
}
