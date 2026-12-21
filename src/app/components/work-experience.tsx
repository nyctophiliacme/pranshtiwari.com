import { DateRange } from "@/components/ui/date-range";
import { EntryLogo } from "@/components/ui/entry-logo";
import { ExternalLink } from "@/components/ui/external-link";
import { HighlightList } from "@/components/ui/highlight-list";
import { InlineText } from "@/components/ui/inline-text";
import { Section } from "@/components/ui/section";
import { TagList } from "@/components/ui/tag-list";
import { SECTION_TITLES } from "@/data/resume-data";
import { getEmploymentRange } from "@/lib/resume";
import type { Role, WorkEntry } from "@/lib/types";

interface RoleTitleProps {
  role: Role;
}

function RoleTitle({ role }: RoleTitleProps) {
  return (
    <h4 className="text-base leading-snug text-body">
      {role.team ? `${role.title} · ${role.team}` : role.title}
      <span className="whitespace-nowrap text-muted-foreground">
        {" "}
        · {role.location}
      </span>
    </h4>
  );
}

interface RoleDetailsProps {
  role: Role;
}

function RoleDetails({ role }: RoleDetailsProps) {
  return (
    <div className="mt-1.5 text-pretty text-[15px] text-body">
      {role.description && (
        <p className="italic">
          <InlineText text={role.description} />
        </p>
      )}
      <HighlightList highlights={role.highlights} />
    </div>
  );
}

interface WorkExperienceItemProps {
  work: WorkEntry;
}

function WorkExperienceItem({ work }: WorkExperienceItemProps) {
  const { company, logo, link, badges, roles } = work;
  const range = getEmploymentRange(work);
  const [only] = roles;

  return (
    <>
      <div className="space-y-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
          <h3 className="flex items-baseline gap-2.5 font-sans text-[17px] font-semibold leading-snug">
            <EntryLogo src={logo} />
            <ExternalLink href={link} label={`${company} on LinkedIn`}>
              {company}
            </ExternalLink>
          </h3>
          <DateRange
            start={range.start}
            end={range.end}
            label="Employment period"
          />
        </div>
        {roles.length === 1 && <RoleTitle role={only} />}
      </div>
      {roles.length === 1 ? (
        <RoleDetails role={only} />
      ) : (
        <ol
          className="mt-3 space-y-4 border-l border-border pl-4"
          aria-label={`Roles at ${company}`}
        >
          {roles.map((role) => (
            <li key={`${role.title}-${role.start}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                <RoleTitle role={role} />
                <DateRange
                  start={role.start}
                  end={role.end}
                  label="Role period"
                />
              </div>
              <RoleDetails role={role} />
            </li>
          ))}
        </ol>
      )}
      <TagList tags={badges} label="Skills" className="mt-2" />
    </>
  );
}

interface WorkExperienceProps {
  work: WorkEntry[];
}

export function WorkExperience({ work }: WorkExperienceProps) {
  return (
    <Section title={SECTION_TITLES.work} titleId="work-experience">
      <div className="space-y-8">
        {work.map((item) => (
          <article key={item.company}>
            <WorkExperienceItem work={item} />
          </article>
        ))}
      </div>
    </Section>
  );
}
