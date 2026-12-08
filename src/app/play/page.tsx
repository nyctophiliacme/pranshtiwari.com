import type { Metadata } from "next";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { RESUME_DATA } from "@/data/resume-data";
import { Game } from "./game";

const TITLE = "A Day in the Life of a Developer";

export const metadata: Metadata = {
  title: `${TITLE} – ${RESUME_DATA.name}`,
  description:
    "A small running game about a developer's day and on-call night.",
  // A side game, not a page to send searchers to.
  robots: { index: false },
};

export default function PlayPage() {
  const linkedIn = RESUME_DATA.contact.social.find(
    ({ icon }) => icon === "linkedin"
  )?.url;

  return (
    <main className="mx-auto max-w-6xl space-y-4 p-4 md:p-12">
      <div className="flex items-start justify-between gap-4">
        <h1 className="font-sans text-2xl font-bold">{TITLE}</h1>
        <ThemeToggle />
      </div>
      <p className="text-sm text-body">
        Let&apos;s see how long you can survive! Jump the work, duck the
        messages, grab the coffee.
      </p>
      <Game
        owner={RESUME_DATA.name.split(" ")[0]}
        email={RESUME_DATA.contact.email}
        linkedIn={linkedIn}
      />
      <p className="text-[13px] text-muted-foreground">
        Space or ↑ to jump, ↓ to duck. On a phone: tap anywhere to jump, swipe
        down to duck.
      </p>
      <Link className="mt-6 inline-block text-[13px] underline" href="/">
        ← Back
      </Link>
    </main>
  );
}
