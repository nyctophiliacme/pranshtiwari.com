import type { ResumeData } from "@/lib/types";
import avatar from "./avatar.jpg";

export const RESUME_DATA: ResumeData = {
  name: "Bartosz Jarocki",
  location: "Wrocław, Poland, CET",
  locationLink: "https://www.google.com/maps/place/Wrocław",
  about: "Full Stack Engineer building products from the ground up.",
  summary:
    "Full Stack Engineer with 15+ years of experience and 10+ years working remotely. Building high-performance web applications, leading distributed teams, and creating open source tools used by thousands of developers.",
  avatar,
  siteUrl: "https://cv.jarocki.me",
  personalWebsiteUrl: "https://jarocki.me",
  contact: {
    email: "bartosz.jarocki@hey.com",
    tel: "",
    social: [
      {
        name: "GitHub",
        url: "https://github.com/BartoszJarocki",
        icon: "github",
      },
      {
        name: "LinkedIn",
        url: "https://www.linkedin.com/in/bjarocki/",
        icon: "linkedin",
      },
      {
        name: "X",
        url: "https://x.com/BartoszJarocki",
        icon: "x",
      },
    ],
  },
  education: [
    {
      school: "Wrocław University of Technology",
      degree: "Bachelor's Degree in Control systems engineering and Robotics",
      link: "https://pwr.edu.pl",
      start: "2007",
      end: "2010",
      note: "Fixture note",
      highlights: [
        {
          lead: "Fixture lead.",
          text: "Fixture bullet with a [fixture link](https://pwr.edu.pl/en).",
        },
      ],
    },
  ],
  work: [
    {
      company: "Motion",
      link: "https://motionapp.com/",
      badges: ["Remote", "AI", "React", "Next.js", "TypeScript", "AdonisJS"],
      roles: [
        {
          title: "Senior Software Engineer",
          location: "Remote",
          start: "2025",
          end: null,
          description:
            "Building an internal AI agents platform that enables marketing teams to create and manage AI-powered workflows.",
          highlights: [],
        },
      ],
    },
    {
      company: "Film.io",
      link: "https://film.io",
      badges: ["Remote", "React", "Next.js", "TypeScript", "Node.js"],
      roles: [
        {
          title: "Software Architect",
          location: "Remote",
          start: "2024",
          end: "2025",
          description:
            "Led technical architecture of a blockchain-based film funding platform.",
          highlights: [
            {
              text: "Architected migration from CRA to Next.js for improved performance, SEO, and DX",
            },
            {
              text: "Established release process enabling faster deployments and reliable rollbacks",
            },
            {
              text: "Implemented system-wide monitoring and security improvements",
            },
          ],
        },
      ],
    },
    {
      company: "Parabol",
      link: "https://parabol.co",
      badges: [
        "Remote",
        "React",
        "TypeScript",
        "Node.js",
        "GraphQL",
        "Tailwind CSS",
      ],
      roles: [
        {
          title: "Senior Full Stack Developer",
          location: "Remote",
          start: "2021",
          end: "2024",
          description:
            "Led a product squad building an enterprise agile meeting platform.",
          highlights: [
            {
              text: "Built design system with Tailwind CSS, improving development speed and time to market",
            },
            {
              text: "Implemented engineering practices: PR automation, code review guidelines, and workflows",
            },
            {
              text: "Open source contributions to Relay DevTools and React i18n tooling",
            },
          ],
        },
      ],
    },
    {
      company: "Clevertech",
      link: "https://clevertech.biz",
      badges: ["Remote", "React", "TypeScript", "Node.js", "Android", "Kotlin"],
      roles: [
        {
          title: "Full Stack Developer",
          location: "Remote",
          start: "2018",
          end: "2021",
          description: "Led distributed teams across multiple client projects.",
          highlights: [
            {
              lead: "Evercast.",
              text: "Led the frontend team building a [real-time platform](https://evercast.us) supporting 30+ users per room with HD streaming and collaboration tools.",
            },
            {
              text: "Led development teams across multiple successful client projects",
            },
          ],
        },
        {
          title: "Lead Android Developer",
          location: "Remote",
          start: "2015",
          end: "2018",
          highlights: [
            {
              text: "Developed offline-first Android app for DKMS, improving donor registration process",
            },
          ],
        },
      ],
    },
    {
      company: "Jojo Mobile",
      link: "https://bsgroup.eu/",
      badges: ["On Site", "Android", "Java", "Kotlin"],
      roles: [
        {
          title: "Android Developer → Lead Android Developer",
          location: "Remote",
          start: "2012",
          end: "2015",
          description:
            "First Android developer, grew and led a team of 15+ engineers. Established mobile engineering culture and delivery processes.",
          highlights: [
            {
              text: "Developed apps for major Polish companies including LOT, Polskie Radio, and Agora",
            },
            {
              text: "Built and mentored high-performing mobile development team",
            },
          ],
        },
      ],
    },
    {
      company: "Nokia Siemens Networks",
      link: "https://www.nokia.com",
      badges: ["On Site", "C/C++", "LTE", "Agile"],
      roles: [
        {
          title: "C/C++ Developer",
          location: "Remote",
          start: "2010",
          end: "2012",
          description:
            "Developed software for LTE base stations at enterprise scale. Built strong foundations in software architecture, testing practices, and cross-team collaboration.",
          highlights: [],
        },
      ],
    },
  ],
  skills: [
    {
      name: "Frontend",
      items: ["React/Next.js", "TypeScript", "Tailwind CSS"],
    },
    { name: "Backend", items: ["Node.js", "GraphQL", "WebSockets"] },
  ],
  blog: [
    {
      title: "Sunsetting PHP at Miro: With AI as a Force Multiplier",
      url: "https://miro.com/articles/engineering/sunsetting-php-at-miro/",
      publisher: "Miro Engineering Blog",
      date: "Nov 2026",
    },
    {
      title:
        "Simulate Before You Delete: A Careful Cleanup of 65 Million Dormant Records",
      url: "https://miro.com/articles/engineering/simulate-before-you-delete/",
      publisher: "Miro Engineering Blog",
      date: "Nov 2026",
    },
  ],
  projects: [
    {
      title: "Monito",
      techStack: ["TypeScript", "Next.js", "AI", "Browser Extension"],
      description: "Autonomous QA AI agent for web applications",
      link: "https://monito.dev/",
    },
    {
      title: "43frames",
      techStack: ["TypeScript", "Next.js", "AI"],
      description: "AI-powered image and video generation studio",
      link: "https://43frames.com/",
    },
    {
      title: "Minimalist CV",
      techStack: ["TypeScript", "Next.js", "Tailwind CSS"],
      description:
        "Open source, print-friendly CV template. 9,600+ stars on GitHub",
      link: "https://github.com/BartoszJarocki/cv",
    },
  ],
};

export const SECTION_TITLES = {
  summary: "About",
  work: "Experience",
  blog: "Writing",
  skills: "Skills",
  education: "Education",
  projects: "Projects",
} satisfies Partial<Record<keyof ResumeData, string>>;
