import { Section } from "@/components/ui/section";
import { SECTION_TITLES } from "@/data/resume-data";

interface SummaryProps {
  summary: string;
}

export function Summary({ summary }: SummaryProps) {
  return (
    <Section title={SECTION_TITLES.summary} titleId="about-section">
      <div className="text-pretty text-[15px] text-body print:text-[12px] print:leading-tight">
        {summary}
      </div>
    </Section>
  );
}
