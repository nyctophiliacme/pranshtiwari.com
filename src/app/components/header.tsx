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
    <p className="max-w-md items-center text-pretty text-sm text-foreground">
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
    <div className="flex items-center gap-x-1 pt-1">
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

export function Header() {
  const contactLinks = getContactLinks(RESUME_DATA);

  return (
    <header className="flex flex-col-reverse items-start gap-4 min-[400px]:flex-row min-[400px]:items-center min-[400px]:justify-between">
      <div className="space-y-1.5 min-[400px]:flex-1">
        <h1
          className="font-sans text-[26px] font-bold leading-none tracking-[-0.01em] sm:text-[30px]"
          id="resume-name"
        >
          {RESUME_DATA.name}
        </h1>
        <p className="max-w-md text-pretty text-[15px] text-body">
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
      </div>

      {/* The cutout sits low in a tinted circle so the shoulders end on its curve. Below 400px the title,
          gap and photo don't fit side by side, so the photo goes above the name, smaller. */}
      <div className="size-24 shrink-0 overflow-hidden rounded-full bg-muted min-[400px]:size-32">
        <Image
          className="size-full translate-y-2 scale-[1.04] object-cover object-top"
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
