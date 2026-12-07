import { DateRange } from "@/components/ui/date-range";
import { ExternalArrow } from "@/components/ui/external-arrow";
import { HighlightList } from "@/components/ui/highlight-list";
import { InlineText } from "@/components/ui/inline-text";
import { Section } from "@/components/ui/section";
import { TagList } from "@/components/ui/tag-list";
import { SECTION_TITLES } from "@/data/resume-data";
import { getEmploymentRange } from "@/lib/resume";
import type { Role, WorkEntry } from "@/lib/types";

interface CompanyLinkProps {
  company: WorkEntry["company"];
  link: WorkEntry["link"];
}

function CompanyLink({ company, link }: CompanyLinkProps) {
  if (!link) return company;

  return (
    <a
      className="hover:underline"
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${company} on LinkedIn`}
    >
      {company}
      <ExternalArrow />
    </a>
  );
}

interface RoleTitleProps {
  role: Role;
}

function RoleTitle({ role }: RoleTitleProps) {
  return (
    <h4 className="text-[15px] leading-snug text-body print:text-[12px] print:leading-tight">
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
    <div className="mt-1.5 text-pretty text-[13px] leading-relaxed text-body print:mt-0.5 print:text-[10px] print:leading-tight">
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
  const { company, link, badges, roles } = work;
  const range = getEmploymentRange(work);
  const [only] = roles;

  return (
    <>
      <div className="space-y-1 print:space-y-0.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
          <h3 className="font-sans text-base font-semibold leading-snug print:text-[12px] print:leading-none">
            <CompanyLink company={company} link={link} />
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
          className="mt-3 space-y-4 border-l border-border pl-4 print:mt-1 print:space-y-1.5 print:pl-3"
          aria-label={`Roles at ${company}`}
        >
          {roles.map((role) => (
            <li
              key={`${role.title}-${role.start}`}
              className="print:break-inside-avoid"
            >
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
      <TagList tags={badges} label="Skills" className="mt-2 print:mt-0.5" />
    </>
  );
}

interface WorkExperienceProps {
  work: WorkEntry[];
}

export function WorkExperience({ work }: WorkExperienceProps) {
  return (
    <Section title={SECTION_TITLES.work} titleId="work-experience">
      <div className="space-y-8 print:space-y-1.5">
        {work.map((item) => (
          <article key={item.company} className="print:break-inside-avoid">
            <WorkExperienceItem work={item} />
          </article>
        ))}
      </div>
    </Section>
  );
}
