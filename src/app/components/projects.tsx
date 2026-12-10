import { ExternalLink } from "@/components/ui/external-link";
import { Section } from "@/components/ui/section";
import { TagList } from "@/components/ui/tag-list";
import { SECTION_TITLES } from "@/data/resume-data";
import type { Project } from "@/lib/types";

interface ProjectItemProps {
  project: Project;
}

function ProjectItem({ project }: ProjectItemProps) {
  const { title, description, techStack, link } = project;

  return (
    <>
      <h3 className="font-sans text-[17px] font-semibold leading-snug">
        <ExternalLink href={link} label={`${title} project (opens in new tab)`}>
          {title}
        </ExternalLink>
      </h3>
      <p className="mt-1 text-pretty text-[15px] text-body">{description}</p>
      <TagList tags={techStack} label="Technologies used" className="mt-2" />
    </>
  );
}

interface ProjectsProps {
  projects: Project[];
}

export function Projects({ projects }: ProjectsProps) {
  return (
    <Section
      title={SECTION_TITLES.projects}
      titleId="side-projects"
      className="scroll-mb-16"
    >
      <div className="grid grid-cols-1 gap-x-6 gap-y-8 md:grid-cols-2 lg:grid-cols-3">
        {projects.map((project) => (
          <article key={project.title}>
            <ProjectItem project={project} />
          </article>
        ))}
      </div>
    </Section>
  );
}
