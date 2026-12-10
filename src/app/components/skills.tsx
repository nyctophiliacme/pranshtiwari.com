import { Section } from "@/components/ui/section";
import { SECTION_TITLES } from "@/data/resume-data";
import type { SkillGroup } from "@/lib/types";

interface SkillsProps {
  skills: readonly SkillGroup[];
}

// Keeps "large-scale" and the like whole instead of breaking at the hyphen.
const keepHyphenatedWords = (text: string) =>
  text.split(/([\w.]+-[\w.]+)/).map((part, index) =>
    index % 2 ? (
      <span key={part} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    )
  );

export function Skills({ skills }: SkillsProps) {
  return (
    <Section title={SECTION_TITLES.skills} titleId="skills-section">
      <dl className="grid grid-cols-1 gap-y-2 text-[15px] sm:grid-cols-[max-content_1fr] sm:gap-x-4 sm:gap-y-1 print:grid-cols-[9.5rem_1fr] print:gap-x-3 print:gap-y-0 print:text-[10px] print:leading-snug">
        {skills.map(({ name, items }) => (
          <div key={name} className="contents">
            <dt className="whitespace-nowrap font-medium text-foreground">
              {name}
            </dt>
            <dd className="text-body">
              {keepHyphenatedWords(items.join(", "))}
            </dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
