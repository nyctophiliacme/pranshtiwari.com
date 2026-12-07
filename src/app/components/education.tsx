import { DateRange } from "@/components/ui/date-range";
import { ExternalArrow } from "@/components/ui/external-arrow";
import { HighlightList } from "@/components/ui/highlight-list";
import { Section } from "@/components/ui/section";
import { SECTION_TITLES } from "@/data/resume-data";
import type { EducationEntry } from "@/lib/types";

interface EducationItemProps {
  education: EducationEntry;
}

function EducationItem({ education }: EducationItemProps) {
  const { school, link, start, end, note, degree, highlights } = education;

  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
        <h3 className="font-sans text-base font-semibold leading-snug print:text-[12px] print:leading-none">
          {link ? (
            <a
              className="hover:underline"
              href={link}
              target="_blank"
              rel="noopener noreferrer"
            >
              {school}
              <ExternalArrow />
            </a>
          ) : (
            school
          )}
        </h3>
        <div className="flex items-baseline gap-x-2">
          <DateRange start={start} end={end} label="Period" />
          {note && (
            <span className="text-[13px] text-muted-foreground print:text-[10px]">
              · {note}
            </span>
          )}
        </div>
      </div>
      <div className="mt-1 text-[15px] text-body print:mt-0.5 print:text-[12px] print:leading-tight">
        {degree}
      </div>
      <div className="text-pretty text-[13px] leading-relaxed text-body print:text-[10px] print:leading-tight">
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
      <div className="space-y-4 print:space-y-1">
        {education.map((item) => (
          <article key={item.school} className="print:break-inside-avoid">
            <EducationItem education={item} />
          </article>
        ))}
      </div>
    </Section>
  );
}
