import type { Metadata } from "next";
import { BlogHub } from "@/components/blog/blog-hub";
import { JsonLd } from "@/components/seo/json-ld";
import { getPublishedPosts } from "@/lib/cms/blog";
import { getPublishedNewsArticles } from "@/lib/cms/news";
import { SITE_NAME, absoluteUrl, breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
    title: "Investment Blog — Mutual Funds, SIP & Market Insights",
    description:
        "Read Solid Wealth's investment blog for mutual fund analysis, SIP strategy, bond explainers, commodities and NRI tax guides written for Indian investors.",
    path: "/blog",
    keywords: [
        "investment blog india",
        "mutual fund blog",
        "sip investment articles",
        "stock market insights india",
        "personal finance blog india",
    ],
});

// Posts are edited in the admin panel, which refreshes this page on save. The
// timer only matters right after a deploy, before anything has been saved.
export const revalidate = 60;

export default async function BlogPage() {
    const [articles, adminNews] = await Promise.all([getPublishedPosts(), getPublishedNewsArticles()]);
    return (
        <>
            <JsonLd
                data={[
                    breadcrumbJsonLd([
                        { name: "Home", path: "/" },
                        { name: "Blog", path: "/blog" },
                    ]),
                    {
                        "@context": "https://schema.org",
                        "@type": "Blog",
                        name: `${SITE_NAME} Investment Blog`,
                        url: absoluteUrl("/blog"),
                        inLanguage: "en-IN",
                        blogPost: articles.slice(0, 10).map((article) => ({
                            "@type": "BlogPosting",
                            headline: article.title,
                            description: article.summary,
                            url: absoluteUrl(`/blog/${article.id}`),
                            datePublished: article.publishedAt ?? article.date,
                            author: { "@type": "Person", name: article.author.name },
                        })),
                    },
                ]}
            />
            <BlogHub articles={articles} adminNews={adminNews} />
        </>
    );
}
