import type { StaticImageData } from "next/image";

export type SocialIcon = "github" | "linkedin" | "x";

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
  link: string;
  badges: string[];
  /** Newest first. */
  roles: Role[];
}

export interface EducationEntry {
  school: string;
  degree: string;
  start: string;
  end: string | null;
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
    tel: string;
    social: SocialLink[];
  };
  education: EducationEntry[];
  work: WorkEntry[];
  skills: string[];
  projects: Project[];
}
