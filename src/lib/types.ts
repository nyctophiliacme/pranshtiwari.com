// The shape of src/data/resume-data.ts. The page, the text and markdown
// versions, the social card and the JSON-LD all read from that one object.
import type { StaticImageData } from "next/image";

/** Icons the header can draw. A new one also needs an entry in ICON_MAP (header.tsx). */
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
  /** null for the current role, shown as "Present". */
  end: string | null;
  /** One-line team intro. May contain `[label](https://url)` links. */
  description?: string;
  highlights: Highlight[];
}

export interface WorkEntry {
  company: string;
  /** A square logo, about 96px, imported from src/data/logos. Shown at 24px before the name. */
  logo?: StaticImageData;
  /** The company's LinkedIn page. Omit to show the name without a link. */
  link?: string;
  /** Shown under the roles, labelled "Skills". */
  badges: string[];
  /** Newest first. */
  roles: Role[];
}

export interface EducationEntry {
  school: string;
  /** A square logo, about 96px, imported from src/data/logos. Shown at 24px before the name. */
  logo?: StaticImageData;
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
  /** A square logo, about 96px, imported from src/data/logos. Shown at 24px before the name. */
  logo?: StaticImageData;
  techStack: string[];
  description: string;
  link?: string;
}

/** Every list may be empty; its section then disappears everywhere. */
export interface ResumeData {
  name: string;
  location: string;
  /** A map link for the location. */
  locationLink: string;
  /** The line under the name, parts joined with " · ". */
  about: string;
  /** The About section. */
  summary: string;
  /** A transparent PNG cutout imported from src/data. */
  avatar: StaticImageData;
  /** The live site's origin; canonical URLs and JSON-LD build on it. */
  siteUrl: string;
  /** The PDF resume's Google Drive share link; `/resume` serves the file. */
  resumePdf: string;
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
