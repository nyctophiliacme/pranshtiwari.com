import type { StaticImageData } from "next/image";

export type SocialIcon = "github" | "linkedin" | "stackoverflow";

export interface SocialLink {
  name: string;
  url: string;
  icon: SocialIcon;
}

/** A bullet. `text` may contain `[label](https://url)` links. */
export interface Highlight {
  /** Bold lead-in, e.g. "Retired PHP at Miro." */
  lead?: string;
  text: string;
}

export interface Role {
  title: string;
  /** Shown beside the title, e.g. "AWS Billing". Kept out of the page title. */
  team?: string;
  location: string;
  /** Display dates, e.g. "Aug 2023". */
  start: string;
  end: string | null;
  /** One-line team intro. May contain `[label](https://url)` links. */
  description?: string;
  highlights: Highlight[];
}

export interface WorkEntry {
  company: string;
  /** Omit when the company's site is gone. */
  link?: string;
  badges: string[];
  /** Newest first. */
  roles: Role[];
}

export interface EducationEntry {
  school: string;
  link?: string;
  degree: string;
  start: string;
  end: string | null;
  /** Shown after the dates, e.g. "CGPA 8.42". */
  note?: string;
  highlights: Highlight[];
}

export interface BlogPost {
  title: string;
  url: string;
  publisher: string;
  /** Display date, e.g. "Nov 2026". */
  date: string;
}

export interface SkillGroup {
  name: string;
  items: string[];
}

export interface Project {
  title: string;
  techStack: string[];
  description: string;
  link?: string;
}

export interface ResumeData {
  name: string;
  location: string;
  locationLink: string;
  about: string;
  summary: string;
  avatar: StaticImageData;
  siteUrl: string;
  personalWebsiteUrl?: string;
  contact: {
    email: string;
    social: SocialLink[];
  };
  education: EducationEntry[];
  work: WorkEntry[];
  skills: SkillGroup[];
  projects: Project[];
  blog: BlogPost[];
}
