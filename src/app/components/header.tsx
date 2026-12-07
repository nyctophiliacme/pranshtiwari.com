import { GlobeIcon, MailIcon, MapPinIcon } from "lucide-react";
import Image from "next/image";
import type React from "react";
import { GitHubIcon } from "@/components/icons/github-icon";
import { LinkedInIcon } from "@/components/icons/linkedin-icon";
import { StackOverflowIcon } from "@/components/icons/stackoverflow-icon";
import { ThemeToggle } from "@/components/theme-toggle";
import { RESUME_DATA } from "@/data/resume-data";
import {
  type ContactIcon,
  type ContactLink,
  getContactLinks,
} from "@/lib/resume";

const ICON_MAP: Record<
  ContactIcon,
  React.ComponentType<React.SVGProps<SVGSVGElement>>
> = {
  github: GitHubIcon,
  linkedin: LinkedInIcon,
  stackoverflow: StackOverflowIcon,
  globe: GlobeIcon,
  mail: MailIcon,
};

interface LocationLinkProps {
  location: string;
  locationLink: string;
}

function LocationLink({ location, locationLink }: LocationLinkProps) {
  return (
    <p className="max-w-md items-center text-pretty text-[13px] text-foreground">
      <a
        className="inline-flex gap-x-1.5 align-baseline leading-none hover:underline"
        href={locationLink}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Location: ${location}`}
      >
        <MapPinIcon className="size-3" aria-hidden="true" />
        {location}
      </a>
    </p>
  );
}

interface SocialButtonProps {
  href: string;
  iconType: ContactIcon;
  label: string;
}

function SocialButton({ href, iconType, label }: SocialButtonProps) {
  const IconComponent = ICON_MAP[iconType];

  return (
    <a
      className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
      href={href}
      aria-label={label}
      target="_blank"
      rel="noopener noreferrer"
    >
      <IconComponent className="size-4" aria-hidden="true" />
    </a>
  );
}

interface ContactLinksProps {
  links: ContactLink[];
}

function ContactButtons({ links }: ContactLinksProps) {
  return (
    <div className="flex items-center gap-x-1 pt-1 print:hidden">
      <ul className="flex gap-x-1" aria-label="Contact links">
        {links.map(({ href, label, icon }) => (
          <li key={label}>
            <SocialButton href={href} iconType={icon} label={label} />
          </li>
        ))}
      </ul>
      <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />
      <ThemeToggle />
    </div>
  );
}

function PrintContact({ links }: ContactLinksProps) {
  return (
    <div className="hidden flex-wrap gap-x-2 text-sm text-muted-foreground print:flex print:text-[12px] print:leading-tight">
      {links.map(({ label, href, text }, index) => (
        <span key={label} className="inline-flex gap-x-2">
          <a className="text-foreground underline" href={href}>
            {text}
          </a>
          {index < links.length - 1 && <span aria-hidden="true">/</span>}
        </span>
      ))}
    </div>
  );
}

export function Header() {
  const contactLinks = getContactLinks(RESUME_DATA);

  return (
    <header className="flex items-center justify-between gap-x-4">
      <div className="flex-1 space-y-1.5 print:space-y-1">
        <h1
          className="font-sans text-[26px] font-bold leading-none tracking-[-0.01em] sm:text-[30px] print:text-[24px]"
          id="resume-name"
        >
          {RESUME_DATA.name}
        </h1>
        <p className="max-w-md text-pretty text-sm text-body print:text-[12px] print:leading-tight">
          {RESUME_DATA.about.split(" · ").map((part, index, parts) => (
            <span key={part}>
              <span className="whitespace-nowrap">
                {part}
                {index < parts.length - 1 && "\u00a0·"}
              </span>{" "}
            </span>
          ))}
        </p>

        <LocationLink
          location={RESUME_DATA.location}
          locationLink={RESUME_DATA.locationLink}
        />

        <ContactButtons links={contactLinks} />

        <PrintContact links={contactLinks} />
      </div>

      {/* The cutout sits low in a tinted circle so the shoulders end on its curve. */}
      <div className="size-32 shrink-0 overflow-hidden rounded-full bg-muted">
        <Image
          className="size-32 translate-y-2 scale-[1.04] object-cover object-top"
          src={RESUME_DATA.avatar}
          alt={`${RESUME_DATA.name}'s profile picture`}
          width={128}
          height={128}
          sizes="128px"
          quality={90}
          preload={true}
        />
      </div>
    </header>
  );
}
