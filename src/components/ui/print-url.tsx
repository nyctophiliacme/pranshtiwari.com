import { displayUrl } from "@/lib/resume";

interface PrintUrlProps {
  href: string;
}

/** The address written out, since a printed link can't be clicked. */
export function PrintUrl({ href }: PrintUrlProps) {
  return (
    <a
      className="hidden underline print:block print:break-words print:text-[10px] print:leading-tight"
      href={href}
    >
      {displayUrl(href)}
    </a>
  );
}
