import { ExternalArrow } from "@/components/ui/external-arrow";
import { Section } from "@/components/ui/section";
import { SECTION_TITLES } from "@/data/resume-data";
import { displayUrl } from "@/lib/resume";
import type { BlogPost } from "@/lib/types";

interface BlogItemProps {
  post: BlogPost;
}

function BlogItem({ post }: BlogItemProps) {
  const { title, url, publisher, date } = post;

  return (
    <>
      <h3 className="font-sans text-base font-semibold leading-snug print:text-[12px] print:leading-tight">
        <a
          className="hover:underline"
          href={url}
          target="_blank"
          rel="noopener noreferrer"
        >
          {title}
          <ExternalArrow />
        </a>
      </h3>
      <p className="mt-0.5 text-[13px] text-muted-foreground print:text-[10px] print:leading-tight">
        {publisher} · {date}
      </p>
      <a
        className="hidden underline print:block print:break-words print:text-[10px] print:leading-tight"
        href={url}
      >
        {displayUrl(url)}
      </a>
    </>
  );
}

interface BlogProps {
  posts: BlogPost[];
}

export function Blog({ posts }: BlogProps) {
  return (
    <Section title={SECTION_TITLES.blog} titleId="writing">
      <div className="space-y-4 print:space-y-1">
        {posts.map((post) => (
          <article key={post.url} className="print:break-inside-avoid">
            <BlogItem post={post} />
          </article>
        ))}
      </div>
    </Section>
  );
}
