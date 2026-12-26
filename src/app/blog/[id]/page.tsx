import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogDetail } from "@/components/blog/blog-detail";
import { JsonLd } from "@/components/seo/json-ld";
import { resolvePostBlocks } from "@/lib/blog-blocks";
import { getPublishedPost, getPublishedPosts } from "@/lib/cms/blog";
import { SITE_NAME, absoluteUrl, breadcrumbJsonLd, faqJsonLd, pageMetadata } from "@/lib/seo";

// Trims to the last full word inside the limit rather than mid-word.
function truncateForSearch(text: string, limit = 155): string {
    if (text.length <= limit) return text;
    const clipped = text.slice(0, limit);
    return `${clipped.slice(0, clipped.lastIndexOf(" ")).replace(/[,;:.]$/, "")}…`;
}

interface BlogPostPageProps {
    params: Promise<{ id: string }>;
}

// Prerendered so each article is crawlable HTML rather than a shell the client
// fills in. Posts published later in the admin panel render on first visit and
// are cached from then on; saving a post refreshes its page.
export async function generateStaticParams() {
    return (await getPublishedPosts()).map((article) => ({ id: article.id }));
}

export const revalidate = 60;

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
    const { id } = await params;
    const article = await getPublishedPost(id);
    if (!article) return { title: "Article not found", robots: { index: false } };
    return pageMetadata({
        title: article.title,
        // Article summaries are written for the page, not for a search result;
        // anything past ~155 characters is cut off by Google anyway.
        description: truncateForSearch(article.summary),
        path: `/blog/${article.id}`,
        keywords: article.tags,
        type: "article",
        publishedTime: article.publishedAt ?? article.date,
    });
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
    const { id } = await params;
    const article = await getPublishedPost(id);
    if (!article) notFound();

    const allPosts = await getPublishedPosts();
    const recentPosts = allPosts.filter((post) => post.id !== article.id).slice(0, 5);
    const relatedPosts = allPosts.filter((post) => article.relatedPostIds.includes(post.id)).slice(0, 3);
    // Charts and figures in the post, worked out here so their numbers are in the page HTML.
    const blocks = await resolvePostBlocks(article.content);

    return (
        <>
            <JsonLd
                data={[
                    {
                        "@context": "https://schema.org",
                        "@type": "BlogPosting",
                        headline: article.title,
                        description: article.summary,
                        image: article.image.startsWith("http") ? article.image : absoluteUrl(article.image),
                        datePublished: article.publishedAt ?? article.date,
                        dateModified: article.updatedAt ?? article.publishedAt ?? article.date,
                        articleSection: article.category,
                        keywords: article.tags.join(", "),
                        inLanguage: "en-IN",
                        mainEntityOfPage: { "@type": "WebPage", "@id": absoluteUrl(`/blog/${article.id}`) },
                        author: { "@type": "Person", name: article.author.name, jobTitle: article.author.role },
                        publisher: {
                            "@type": "Organization",
                            name: SITE_NAME,
                            logo: { "@type": "ImageObject", url: absoluteUrl("/logo.png") },
                        },
                    },
                    breadcrumbJsonLd([
                        { name: "Home", path: "/" },
                        { name: "Blog", path: "/blog" },
                        { name: article.title, path: `/blog/${article.id}` },
                    ]),
                    ...(article.faqs?.length
                        ? [faqJsonLd(article.faqs.map((faq) => ({ question: faq.question, answer: faq.answer })))]
                        : []),
                ]}
            />
            <BlogDetail article={article} blocks={blocks} recentPosts={recentPosts} relatedPosts={relatedPosts} />
        </>
    );
}
