import { ExternalLink } from "@/components/ui/external-link";
import { PrintUrl } from "@/components/ui/print-url";
import { Section } from "@/components/ui/section";
import { SECTION_TITLES } from "@/data/resume-data";
import type { BlogPost } from "@/lib/types";

interface BlogItemProps {
  post: BlogPost;
}

function BlogItem({ post }: BlogItemProps) {
  const { title, url, publisher, date } = post;

  return (
    <>
      <h3 className="font-sans text-base font-semibold leading-snug print:text-[12px] print:leading-tight">
        <ExternalLink href={url}>{title}</ExternalLink>
      </h3>
      <p className="mt-0.5 text-[13px] text-muted-foreground print:text-[10px] print:leading-tight">
        {publisher} · {date}
      </p>
      <PrintUrl href={url} />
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
