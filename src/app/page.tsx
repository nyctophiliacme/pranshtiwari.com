import Link from "next/link";
import type React from "react";
import { CommandMenu } from "@/components/command-menu";
import { RESUME_DATA } from "@/data/resume-data";
import { getContactLinks, getSections, type SectionKey } from "@/lib/resume";
import { generateResumeStructuredData } from "@/lib/structured-data";
import { Blog } from "./components/blog";
import { Education } from "./components/education";
import { Header } from "./components/header";
import { Projects } from "./components/projects";
import { Skills } from "./components/skills";
import { Summary } from "./components/summary";
import { WorkExperience } from "./components/work-experience";

export default function ResumePage() {
  const structuredData = generateResumeStructuredData();
  const commandMenuLinks = getContactLinks(RESUME_DATA).filter(
    ({ icon }) => icon !== "mail"
  );
  const content: Record<SectionKey, React.ReactNode> = {
    summary: <Summary summary={RESUME_DATA.summary} />,
    work: <WorkExperience work={RESUME_DATA.work} />,
    blog: <Blog posts={RESUME_DATA.blog} />,
    education: <Education education={RESUME_DATA.education} />,
    skills: <Skills skills={RESUME_DATA.skills} />,
    projects: <Projects projects={RESUME_DATA.projects} />,
  };

  return (
    <>
      <script type="application/ld+json">
        {JSON.stringify(structuredData)}
      </script>
      <main
        className="container relative mx-auto scroll-my-12 overflow-auto p-4 print:p-0 md:p-16"
        id="main-content"
      >
        <section
          className="mx-auto w-full max-w-2xl space-y-8 print:max-w-none print:space-y-3"
          aria-label="Resume Content"
        >
          <Header />

          {getSections(RESUME_DATA).map((key) => (
            <div key={key}>{content[key]}</div>
          ))}

          <p className="text-[15px] text-body print:hidden">
            Thanks for reading this far. If you need a break, I made a small
            game:{" "}
            <Link className="text-foreground underline" href="/play">
              A Day in the Life of a Developer
            </Link>
            .
          </p>
        </section>

        <CommandMenu links={commandMenuLinks} />
      </main>
    </>
  );
}
