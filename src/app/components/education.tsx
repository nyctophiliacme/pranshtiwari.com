import { DateRange } from "@/components/ui/date-range";
import { EntryLogo } from "@/components/ui/entry-logo";
import { ExternalLink } from "@/components/ui/external-link";
import { HighlightList } from "@/components/ui/highlight-list";
import { Section } from "@/components/ui/section";
import { SECTION_TITLES } from "@/data/resume-data";
import type { EducationEntry } from "@/lib/types";

interface EducationItemProps {
  education: EducationEntry;
}

function EducationItem({ education }: EducationItemProps) {
  const { school, logo, link, start, end, note, degree, highlights } =
    education;

  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
        <h3 className="flex items-baseline gap-2.5 font-sans text-[17px] font-semibold leading-snug">
          <EntryLogo src={logo} />
          <ExternalLink href={link}>{school}</ExternalLink>
        </h3>
        <div className="flex items-baseline gap-x-2">
          <DateRange start={start} end={end} label="Period" />
          {note && (
            <span className="text-sm text-muted-foreground">· {note}</span>
          )}
        </div>
      </div>
      <div className="mt-1 text-base text-body">{degree}</div>
      <div className="text-pretty text-[15px] text-body">
        <HighlightList highlights={highlights} />
      </div>
    </>
  );
}

interface EducationListProps {
  education: readonly EducationEntry[];
}

export function Education({ education }: EducationListProps) {
  return (
    <Section title={SECTION_TITLES.education} titleId="education-section">
      <div className="space-y-4">
        {education.map((item) => (
          <article key={item.school}>
            <EducationItem education={item} />
          </article>
        ))}
      </div>
    </Section>
  );
}
