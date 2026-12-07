import { cn } from "@/lib/utils";

interface TagListProps {
  tags: readonly string[];
  /** Accessible name for the list, e.g. "Skills". */
  label: string;
  className?: string;
}

/** Tags on one wrapping line, separated by dots that stay with the tag before. */
export function TagList({ tags, label, className }: TagListProps) {
  if (tags.length === 0) return null;

  return (
    <ul
      className={cn(
        "text-[13px] leading-relaxed text-muted-foreground print:text-[9px] print:leading-snug",
        className
      )}
      aria-label={label}
    >
      {tags.map((tag, index) => (
        <li key={tag} className="inline whitespace-nowrap">
          {tag}
          {index < tags.length - 1 && (
            <span
              className="whitespace-normal text-muted-foreground"
              aria-hidden="true"
            >
              {"\u00a0· "}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
