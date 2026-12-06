import { Section } from "@/components/ui/section";
import { SECTION_TITLES } from "@/data/resume-data";
import type { SkillGroup } from "@/lib/types";

interface SkillsProps {
  skills: readonly SkillGroup[];
}

export function Skills({ skills }: SkillsProps) {
  return (
    <Section title={SECTION_TITLES.skills} titleId="skills-section">
      <dl className="grid grid-cols-1 gap-y-2 text-sm sm:grid-cols-[11rem_1fr] sm:gap-x-4 sm:gap-y-1 print:grid-cols-[9.5rem_1fr] print:gap-x-3 print:gap-y-0 print:text-[10px] print:leading-snug">
        {skills.map(({ name, items }) => (
          <div key={name} className="contents">
            <dt className="font-medium text-foreground">{name}</dt>
            <dd className="text-body">{items.join(", ")}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
