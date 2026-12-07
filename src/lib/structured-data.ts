import { RESUME_DATA } from "@/data/resume-data";
import { getCurrentRole } from "@/lib/resume";

export function generateResumeStructuredData() {
  const {
    name,
    about,
    siteUrl,
    personalWebsiteUrl,
    contact,
    work,
    education,
    skills,
  } = RESUME_DATA;
  const currentRole = getCurrentRole(work);
  // The photo on a dark tile (src/app/photo.png), as Google's preferred
  // thumbnail for the page.
  const photo = new URL("/photo.png", siteUrl).href;

  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    name: `${name} - Professional Resume`,
    description: `Professional resume and portfolio of ${name}, ${about}`,
    url: siteUrl,
    primaryImageOfPage: photo,
    mainEntity: {
      "@type": "Person",
      name,
      description: about,
      url: siteUrl,
      image: photo,
      sameAs: [
        ...(personalWebsiteUrl ? [personalWebsiteUrl] : []),
        ...contact.social.map(({ url }) => url),
      ],
      jobTitle: currentRole?.title,
      worksFor: currentRole && {
        "@type": "Organization",
        name: currentRole.company,
        sameAs: currentRole.link,
      },
      alumniOf: education.map(({ school }) => ({
        "@type": "EducationalOrganization",
        name: school,
      })),
      knowsAbout: skills.flatMap(({ items }) => items),
    },
  };
}
