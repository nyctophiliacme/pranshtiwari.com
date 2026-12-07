import type React from "react";

interface ExternalLinkProps {
  /** Without one, the children render as plain text. */
  href?: string;
  /** Overrides the accessible name, e.g. "Miro on LinkedIn". */
  label?: string;
  children: React.ReactNode;
}

/** A link that opens in a new tab, marked with ↗ on screen but not in print. */
export function ExternalLink({ href, label, children }: ExternalLinkProps) {
  if (!href) return children;

  return (
    <a
      className="hover:underline"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
    >
      {children}
      <span
        className="font-normal text-muted-foreground print:hidden"
        aria-hidden="true"
      >
        {"\u00a0↗"}
      </span>
    </a>
  );
}
