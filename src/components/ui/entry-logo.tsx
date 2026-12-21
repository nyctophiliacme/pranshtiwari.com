import Image, { type StaticImageData } from "next/image";

interface EntryLogoProps {
  src?: StaticImageData;
}

/**
 * A company, project or school logo at 24px, before its name in the heading.
 * Decorative: the name beside it says the same, so the alt text is empty.
 * The files are already small (96px) PNGs, so they're served as they are.
 */
export function EntryLogo({ src }: EntryLogoProps) {
  if (!src) return null;
  return (
    <Image
      src={src}
      alt=""
      width={24}
      height={24}
      unoptimized={true}
      className="size-6 shrink-0 self-center rounded-md ring-1 ring-border"
    />
  );
}
