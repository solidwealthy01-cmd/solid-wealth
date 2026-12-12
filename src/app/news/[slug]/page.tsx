import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Lightbulb, Sparkles } from "lucide-react";
import { NewsCard, NewsCardImage } from "@/components/news/news-card";
import { JsonLd } from "@/components/seo/json-ld";
import { ShareLinks } from "@/components/seo/share-links";
import { getPublishedNewsArticle } from "@/lib/cms/news";
import { formatNewsDateTime, getNewsArticle, getNewsPage } from "@/lib/news";
import { SITE_NAME, absoluteUrl, breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

interface NewsArticlePageProps {
    params: Promise<{ slug: string }>;
}

// News written in the admin panel is looked up first; the save action refuses
// addresses the backend already uses, so the two never compete for a slug.
async function findArticle(slug: string) {
    return (await getPublishedNewsArticle(slug)) ?? (await getNewsArticle(slug));
}

// Trims to the last full word inside the limit rather than mid-word.
function truncateForSearch(text: string, limit = 155): string {
    if (text.length <= limit) return text;
    const clipped = text.slice(0, limit);
    return `${clipped.slice(0, clipped.lastIndexOf(" ")).replace(/[,;:.]$/, "")}…`;
}

export async function generateMetadata({ params }: NewsArticlePageProps): Promise<Metadata> {
    const { slug } = await params;
    const article = await findArticle(slug);
    if (!article) return { title: "News not found", robots: { index: false } };

    const base = pageMetadata({
        title: article.title,
        description: truncateForSearch(article.summary),
        path: `/news/${article.slug}`,
        keywords: [article.category_label, "market news india", "investor news"],
        type: "article",
        publishedTime: article.published_at,
    });
    if (!article.image_url) return base;
    return {
        ...base,
        openGraph: { ...base.openGraph, images: [{ url: article.image_url, alt: article.title }] },
        twitter: { ...base.twitter, images: [article.image_url] },
    };
}

export default async function NewsArticlePage({ params }: NewsArticlePageProps) {
    const { slug } = await params;
    const article = await findArticle(slug);
    if (!article) notFound();

    const related = (await getNewsPage({ category: article.category, pageSize: 4 })).results
        .filter((other) => other.slug !== article.slug)
        .slice(0, 3);

    return (
        <>
            <JsonLd
                data={[
                    {
                        "@context": "https://schema.org",
                        "@type": "NewsArticle",
                        headline: article.title,
                        description: article.summary,
                        // Uploaded images have site paths; structured data needs full URLs.
                        ...(article.image_url
                            ? { image: [article.image_url.startsWith("/") ? absoluteUrl(article.image_url) : article.image_url] }
                            : {}),
                        datePublished: article.published_at,
                        dateModified: article.published_at,
                        articleSection: article.category_label,
                        inLanguage: "en-IN",
                        mainEntityOfPage: { "@type": "WebPage", "@id": absoluteUrl(`/news/${article.slug}`) },
                        author: { "@type": "Organization", name: SITE_NAME },
                        publisher: {
                            "@type": "Organization",
                            name: SITE_NAME,
                            logo: { "@type": "ImageObject", url: absoluteUrl("/logo.png") },
                        },
                    },
                    breadcrumbJsonLd([
                        { name: "Home", path: "/" },
                        { name: "News", path: "/news" },
                        { name: article.title, path: `/news/${article.slug}` },
                    ]),
                ]}
            />
            <main className="min-h-screen bg-[#FAFCFF] pb-16 pt-28">
                <article className="mx-auto max-w-3xl px-4 sm:px-6">
                    <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-1.5 text-sm text-[#475467]">
                        <Link href="/news" className="inline-flex items-center gap-1 font-semibold text-[#ff8500] no-underline hover:opacity-80">
                            <ArrowLeft className="size-4" /> News
                        </Link>
                        <span className="text-gray-300">/</span>
                        <Link href={`/news?category=${article.category}`} className="no-underline hover:text-[#ff8500]">
                            {article.category_label}
                        </Link>
                    </nav>

                    <span className="inline-block rounded-full border border-orange-200/70 bg-orange-50 px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-[#e65100]">
                        {article.category_label}
                    </span>
                    <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-[#101828] sm:text-4xl">
                        {article.title}
                    </h1>
                    <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#475467]">
                        <span>
                            Source: <strong className="font-semibold text-[#101828]">{article.source_name}</strong>
                        </span>
                        <span className="text-gray-300">•</span>
                        <time dateTime={article.published_at}>{formatNewsDateTime(article.published_at)}</time>
                        {article.ai_generated && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-500">
                                <Sparkles className="size-3" /> AI summary
                            </span>
                        )}
                    </div>

                    <figure className="mt-6">
                        <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl bg-gray-100">
                            <NewsCardImage article={article} sizes="(min-width: 768px) 768px, 100vw" priority />
                        </div>
                        {article.image_credit && (
                            <figcaption className="mt-2 text-right text-xs text-gray-400">
                                {article.image_credit_url ? (
                                    // Photo attribution required by the image licence; not a news link.
                                    <a href={article.image_credit_url} target="_blank" rel="noopener noreferrer nofollow" className="hover:text-gray-600">
                                        {article.image_credit}
                                    </a>
                                ) : (
                                    article.image_credit
                                )}
                            </figcaption>
                        )}
                    </figure>

                    <p className="mt-7 text-lg font-medium leading-relaxed text-[#101828]">{article.summary}</p>

                    {article.body?.length > 0 && (
                        <div className="mt-6 space-y-5 text-[16px] leading-[1.8] text-[#344054]">
                            {article.body.map((paragraph, index) => (
                                <p key={index}>{paragraph}</p>
                            ))}
                        </div>
                    )}

                    {article.key_points.length > 0 && (
                        <section className="mt-8">
                            <h2 className="text-lg font-bold text-[#101828]">Key points</h2>
                            <ul className="mt-3 space-y-2.5">
                                {article.key_points.map((point) => (
                                    <li key={point} className="flex gap-2.5 text-[15px] leading-relaxed text-[#344054]">
                                        <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[#ff8500]" />
                                        <span>{point}</span>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}

                    {article.investor_impact && (
                        <section className="mt-8 rounded-2xl border border-orange-200 bg-orange-50/60 p-5">
                            <h2 className="flex items-center gap-2 text-base font-bold text-[#101828]">
                                <Lightbulb className="size-5 text-[#ff8500]" /> What it means for investors
                            </h2>
                            <p className="mt-2 text-[15px] leading-relaxed text-[#344054]">{article.investor_impact}</p>
                        </section>
                    )}

                    <p className="mt-8 rounded-xl bg-gray-50 p-4 text-xs leading-relaxed text-gray-500">
                        {article.ai_generated
                            ? `This is an AI-generated summary based on reporting by ${article.source_name}. It is for information only and is not investment advice.`
                            : "This story is for information only and is not investment advice."} Mutual fund investments are subject to market risks; read all scheme
                        related documents carefully.
                    </p>

                    <div className="mt-8">
                        <ShareLinks title={article.title} label="Share this story" />
                    </div>
                </article>

                {related.length > 0 && (
                    <section className="mx-auto mt-14 max-w-6xl px-4 sm:px-6">
                        <div className="mb-4 flex items-end justify-between">
                            <h2 className="text-xl font-bold text-[#101828]">More in {article.category_label}</h2>
                            <Link href={`/news?category=${article.category}`} className="text-sm font-semibold text-[#ff8500] no-underline">
                                View all →
                            </Link>
                        </div>
                        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                            {related.map((other) => (
                                <NewsCard key={other.id} article={other} />
                            ))}
                        </div>
                    </section>
                )}
            </main>
        </>
    );
}
