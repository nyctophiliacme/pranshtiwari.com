import { ExternalLink } from "@/components/ui/external-link";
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
      <h3 className="font-sans text-[17px] font-semibold leading-snug">
        <ExternalLink href={url}>{title}</ExternalLink>
      </h3>
      <p className="mt-0.5 text-sm text-muted-foreground">
        {publisher} · {date}
      </p>
    </>
  );
}

interface BlogProps {
  posts: BlogPost[];
}

export function Blog({ posts }: BlogProps) {
  return (
    <Section title={SECTION_TITLES.blog} titleId="writing">
      <div className="space-y-4">
        {posts.map((post) => (
          <article key={post.url}>
            <BlogItem post={post} />
          </article>
        ))}
      </div>
    </Section>
  );
}
