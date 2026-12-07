import type { ResumeData } from "@/lib/types";
import avatar from "./avatar.jpg";

const BLOG = {
  sunsettingPhp:
    "https://miro.com/articles/engineering/sunsetting-php-at-miro/",
  simulateBeforeDelete:
    "https://miro.com/articles/engineering/simulate-before-you-delete/",
};

export const RESUME_DATA: ResumeData = {
  name: "Pransh Tiwari",
  location: "Berlin, Germany",
  locationLink: "https://www.google.com/maps/place/Berlin",
  about:
    "Senior Software Engineer · Distributed Systems · Platform · AI-Native Engineering",
  summary:
    "I'm a senior software engineer with 9+ years of experience building distributed systems, platform and identity services at Miro and Amazon. I lead cross-team initiatives end to end, from retiring legacy stacks to re-architecting core services. I'm known for turning risky migrations into quiet, incident-free launches. When production breaks, I'm quick to the root cause, steady under pressure and focused on cutting mean time to recovery. I use AI as an everyday force multiplier and share my work through engineering blogs and talks. I believe in working transparently, so I keep an open, daily log of everything I work on.",
  avatar,
  siteUrl: "https://pranshtiwari.com",
  contact: {
    email: "pransh.mail@gmail.com",
    social: [
      {
        name: "LinkedIn",
        url: "https://www.linkedin.com/in/pransh-tiwari/",
        icon: "linkedin",
      },
      {
        name: "GitHub",
        url: "https://github.com/nyctophiliacme",
        icon: "github",
      },
      {
        name: "Stack Overflow",
        url: "https://stackoverflow.com/users/7145177/pransh-tiwari",
        icon: "stackoverflow",
      },
    ],
  },
  work: [
    {
      company: "Miro",
      link: "https://www.linkedin.com/company/mirohq/",
      badges: [
        "Java",
        "Kotlin",
        "Cross-team leadership",
        "AI-native engineering",
      ],
      roles: [
        {
          title: "Senior Software Engineer",
          location: "Berlin, Germany",
          start: "Aug 2023",
          end: null,
          description:
            "Authentication team: login, sign-up, SSO, MFA and the user identity every service relies on.",
          highlights: [
            {
              lead: "Retired PHP at Miro.",
              text: `Migrated 50+ endpoints, handling about a million requests a month, out of a legacy PHP service into their right homes across the platform. With no PHP expertise in-house, this significantly cut on-call load and operational risk. Because that service only ran in Europe, it also made Miro Help Center, Community and several other features available to customers in every region.`,
            },
            {
              lead: "Unlocked critical features on embedded Miro boards.",
              text: "Boards embedded in other apps couldn't use most of the product's features, because those services had no way to verify a viewer's access. Extended the passport, the signed digital ID that every service trusts on every request, to carry that access. Any feature can now support embedded boards with no extra work, starting with Talktrack.",
            },
            {
              lead: "Launched Miro in Japan.",
              text: "Brought the authentication team's dozen-plus services live in the new Japan region, so Japanese customers' data stays in Japan. Drove teams across the company to get their own services running there, then turned the lessons into a playbook that speeds up every future region launch.",
            },
            {
              lead: "Making Miro organization-scoped.",
              text: "Driving one of the company's largest cross-team efforts: re-architecting 3,000+ API endpoints so every request is scoped to its organization. At this scale, manual migration wasn't an option, so we built AI skills that migrate endpoints in bulk. This lays the groundwork for stronger isolation between organizations, which in turn unlocks the next generation of enterprise sign-in.",
            },
            {
              lead: "Operational excellence.",
              text: `Cleaned up 65 million+ dormant records from our user data store and also made it reliable under heavy traffic by redesigning how our DAX cluster is set up. Proposed and cut cloud costs by $50K a year, largely by moving non-production environments to smaller instances. Recognized as an outstanding engineer for rapidly resolving a major company-wide outage.`,
            },
            {
              lead: "Beyond the code.",
              text: "Proposed, planned and moderated a [panel at Miro Women & Allies](https://www.linkedin.com/feed/update/urn:li:activity:7482705488065794048/), at WeAreDevelopers World Congress 2026, with leaders from Superhuman and HelloFresh. Also a regular presenter at engineering demos and a technical interviewer for backend roles.",
            },
          ],
        },
      ],
    },
    {
      company: "Amazon",
      link: "https://www.linkedin.com/company/amazon/",
      badges: ["Java", "Scala", "Spark", "AWS", "React"],
      roles: [
        {
          title: "Software Development Engineer II · AWS Billing",
          location: "Berlin, Germany",
          start: "Nov 2021",
          end: "Jun 2023",
          description:
            "AWS Billing and Metering: computes and processes out-of-cycle bills for AWS services such as EC2, Route 53, Premium Support and Marketplace.",
          highlights: [
            {
              lead: "Scaled a core AWS Billing service 90x.",
              text: "Rebuilt how EC2 Savings Plans offers are processed, from 20K to 1.8M a day, coordinating changes across several AWS Billing teams.",
            },
            {
              lead: "Made a tier-1 AWS Billing service dynamically configurable.",
              text: "Designed and built its AWS AppConfig integration, so allowlists, rate limits and feature releases can be changed in real time with no code push.",
            },
            {
              lead: "Modernized tier-1 services in AWS's isolated US government regions.",
              text: "Migrated them to Amazon Linux 2, reviving and redeploying legacy code packages that had gone untouched for nine years.",
            },
          ],
        },
        {
          title: "Software Development Engineer II · Amazon Business",
          location: "Hyderabad, India",
          start: "Jul 2020",
          end: "Oct 2021",
          description:
            "Amazon Business Analytics: analytics features for Business Prime customers.",
          highlights: [
            {
              lead: "Built Amazon Business Insights.",
              text: "It's an analytics product that helps business customers cut costs, diversify suppliers and stay compliant. Owned everything from the Spark (Scala) pipelines on AWS Glue that analyze order history to the service integrations and React UI that deliver the recommendations.",
            },
            {
              lead: "Grew Spend Visibility adoption by 110%",
              text: "by redesigning the Amazon Business Analytics homepage in React and Redux.",
            },
            {
              lead: "Streamlined Spend Visibility onboarding for Business Prime customers.",
              text: "Validated datasets across the S3 buckets of 100,000+ AWS accounts and rebuilt the onboarding flow.",
            },
          ],
        },
        {
          title: "Software Development Engineer I · Amazon Business",
          location: "Hyderabad, India",
          start: "Mar 2019",
          end: "Jun 2020",
          description:
            "Amazon Business Analytics: reporting and analytics features for business customers.",
          highlights: [
            {
              lead: "Launched Business Prime in France, Italy, Spain and Canada,",
              text: "which grew new business customers by 22%. Also launched a Spend Visibility dashboard that helps customers track their buying patterns and spending goals, and gave Business Prime users unlimited AWS QuickSight Reader licenses.",
            },
            {
              lead: "Designed and built the Embedded Dashboard feature,",
              text: "which shows AWS QuickSight dashboards inside the Amazon Business Analytics homepage. Ran a proof of concept to confirm it was feasible, then moved to QuickSight's public APIs and rolled it out in phases.",
            },
            {
              lead: "Worked on the Reports feature,",
              text: "which shows purchase details at the order level. Fixed bulk invoice downloads, reduced the time to download CSV reports and made the team's services easier to maintain.",
            },
          ],
        },
      ],
    },
    {
      company: "Toppr",
      link: "https://www.linkedin.com/company/toppr-com/",
      badges: ["Node.js", "Socket.io", "Redis", "Kubernetes"],
      roles: [
        {
          title: "Backend Engineer",
          location: "Hyderabad, India",
          start: "Jul 2018",
          end: "Mar 2019",
          description:
            "Backend of Toppr, an EdTech startup offering learning courses and tutoring to students.",
          highlights: [
            {
              lead: "Built Live Challenges.",
              text: "A real-time quiz feature for an EdTech platform (Node.js, Socket.io, Redis, Kubernetes) that raised average daily time spent on the platform from 110 to 140 minutes.",
            },
            {
              lead: "Moved the OTP flow into its own service",
              text: "using AWS SQS and Lambda, which eliminated sign-up drop-offs caused by downtime in the main service.",
            },
            {
              lead: "Cut average API response time by 50%.",
              text: "Used New Relic and Sentry data to speed up feature APIs, load-tested them with Locust and revamped the bookmark feature to reduce server memory and CPU use.",
            },
            {
              lead: "Designed and built a generic system",
              text: "for storing user feedback and ratings for features across the product.",
            },
          ],
        },
      ],
    },
    {
      company: "Oracle",
      link: "https://www.linkedin.com/company/oracle/",
      badges: ["Java", "Oracle ADF", "Oracle JET", "Oracle Database"],
      roles: [
        {
          title: "Applications Engineer",
          location: "Hyderabad, India",
          start: "Jul 2017",
          end: "Jul 2018",
          description:
            "Supply Chain Management Financial Orchestration team: Java, Oracle ADF and Oracle Database.",
          highlights: [
            {
              lead: "Built supply chain financial orchestration features for Oracle Cloud,",
              text: "including UI features with Oracle JET, a JavaScript toolkit that includes RequireJS, Knockout.js and visualization components.",
            },
            {
              lead: "Built an internal bot",
              text: "that automated the team's version-control workflows in ADE, Oracle's internal version control system.",
            },
          ],
        },
      ],
    },
  ],
  blog: [
    {
      title: "Sunsetting PHP at Miro: With AI as a Force Multiplier",
      url: BLOG.sunsettingPhp,
      publisher: "Miro Engineering Blog",
      date: "Nov 2026",
    },
    {
      title:
        "Simulate Before You Delete: A Careful Cleanup of 65 Million Dormant Records",
      url: BLOG.simulateBeforeDelete,
      publisher: "Miro Engineering Blog",
      date: "Nov 2026",
    },
  ],
  skills: [
    { name: "Languages", items: ["Java", "Kotlin", "Python", "Scala", "C++"] },
    {
      name: "Backend",
      items: [
        "Spring",
        "gRPC and REST, across microservices and a large-scale monolith",
      ],
    },
    {
      name: "Databases",
      items: ["DynamoDB", "DAX", "PostgreSQL", "Redis", "Neo4j"],
    },
    {
      name: "Cloud & infrastructure",
      items: [
        "AWS",
        "Kubernetes",
        "Terraform",
        "Grafana",
        "Kibana",
        "Coralogix",
        "Snowflake",
      ],
    },
    {
      name: "Identity & security",
      items: [
        "Authentication and authorization",
        "SSO (SAML, OAuth)",
        "multi-region data residency",
      ],
    },
    { name: "Frontend", items: ["TypeScript", "React", "Next.js"] },
    {
      name: "AI-assisted engineering",
      items: [
        "Claude Code",
        "Cursor",
        "Codex",
        "MCP workflows for development and on-call triage",
      ],
    },
    {
      name: "Leadership & delivery",
      items: [
        "Leading cross-team projects",
        "incident response & post-mortems",
        "design docs & RFCs",
        "mentoring",
        "technical interviewing",
      ],
    },
    { name: "Spoken languages", items: ["English", "Hindi", "German (B1)"] },
  ],
  education: [
    {
      school: "National Institute of Technology, Kurukshetra",
      degree: "B.Tech, Information Technology",
      start: "2013",
      end: "2017",
      note: "CGPA 8.42",
      highlights: [
        {
          text: "Actively pursued competitive programming throughout university on [CodeChef](https://www.codechef.com/users/nyctophiliac), [Codeforces](https://codeforces.com/profile/pransh) and [SPOJ](https://www.spoj.com/users/nyctophiliac/), securing top 50 ranks in several contests. Later set contest problems for DoSelect and [mentored students](https://www.scaler.com/academy/mentor/profile/nyctophiliac/) on problem solving and coding interviews at Scaler Academy.",
        },
        {
          lead: "ACM ICPC Amritapuri Regionals, 2016:",
          text: "ranked 161 in the onsite round.",
        },
        {
          lead: "Microsoft Build the Shield, 2016:",
          text: "All India Rank 70 in a national network-security competition.",
        },
      ],
    },
  ],
  projects: [],
};

export const SECTION_TITLES = {
  summary: "About",
  work: "Experience",
  blog: "Writing",
  skills: "Skills",
  education: "Education",
  projects: "Projects",
} satisfies Partial<Record<keyof ResumeData, string>>;
