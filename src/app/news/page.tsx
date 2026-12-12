import type { Metadata } from "next";
import Link from "next/link";
import { Search, Sparkles } from "lucide-react";
import { NewsCard } from "@/components/news/news-card";
import { NewsNavLink } from "@/components/news/news-nav-link";
import { JsonLd } from "@/components/seo/json-ld";
import { NEWS_CATEGORIES, NEWS_PAGE_SIZE, getNewsCategories, getNewsPage, isNewsCategory, type NewsCategory } from "@/lib/news";
import { getPublishedNewsArticles } from "@/lib/cms/news";
import { filterNews, mergeNewsPage } from "@/lib/cms/news-types";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const metadata: Metadata = pageMetadata({
    title: "Market News for Indian Investors — Stocks, Funds & Economy",
    description:
        "Short, clear briefs on the day's market, mutual fund, economy and commodity news, with what each story means for Indian investors.",
    path: "/news",
    keywords: ["market news india", "stock market news today", "mutual fund news", "rbi news", "sensex nifty news"],
});

interface NewsPageProps {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

function first(value: string | string[] | undefined): string | undefined {
    return Array.isArray(value) ? value[0] : value;
}

function newsHref(params: { category?: NewsCategory; q?: string; page?: number }): string {
    const query = new URLSearchParams();
    if (params.category) query.set("category", params.category);
    if (params.q) query.set("q", params.q);
    if (params.page && params.page > 1) query.set("page", String(params.page));
    const qs = query.toString();
    return qs ? `/news?${qs}` : "/news";
}

export default async function NewsPage({ searchParams }: NewsPageProps) {
    const params = await searchParams;
    const rawCategory = first(params.category);
    const category = isNewsCategory(rawCategory) ? rawCategory : undefined;
    const q = (first(params.q) ?? "").trim().slice(0, 100);
    const page = Math.max(1, Number.parseInt(first(params.page) ?? "1", 10) || 1);

    const [data, counts, adminNews] = await Promise.all([
        getNewsPage({ category, search: q || undefined, page }),
        getNewsCategories(),
        getPublishedNewsArticles(),
    ]);
    // News written in the admin panel is mixed in by date (pinned items lead
    // page 1). Past page 1, the previous page's oldest story marks where this
    // page's date range starts.
    const own = filterNews(adminNews, { category, search: q });
    let newerThan: string | undefined;
    if (page > 1 && own.some((article) => !article.pinned)) {
        const previous = (await getNewsPage({ category, search: q || undefined, page: page - 1 })).results;
        newerThan = previous.reduce<string | undefined>((min, a) => (min === undefined || a.published_at < min ? a.published_at : min), undefined);
    }
    const results = mergeNewsPage(own, data.results, { page, isLastPage: !data.next, newerThan });
    const ownCount = (value: NewsCategory) => adminNews.filter((a) => a.category === value).length;
    const countFor = (value: NewsCategory) => {
        const backend = counts.find((c) => c.value === value)?.count;
        return backend === undefined && ownCount(value) === 0 ? undefined : (backend ?? 0) + ownCount(value);
    };
    const totalPages = Math.max(1, Math.ceil(data.count / NEWS_PAGE_SIZE));
    // Each page leads with one large story; the page size leaves the rest as
    // full rows of the grid.
    const showFeatured = results.length > 2;
    const [featured, ...rest] = results;
    const gridArticles = showFeatured ? rest : results;

    return (
        <>
            <JsonLd
                data={breadcrumbJsonLd([
                    { name: "Home", path: "/" },
                    { name: "News", path: "/news" },
                ])}
            />
            <main className="group/news min-h-screen bg-[#FAFCFF]">
                <section className="border-b border-gray-100 bg-white pb-8 pt-28">
                    <div className="mx-auto max-w-6xl px-4 sm:px-6">
                        <h1 className="text-3xl font-extrabold tracking-tight text-[#101828] sm:text-4xl">Market News</h1>
                        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#475467]">
                            The stories that matter to Indian investors, in a few lines each — with what they mean for your money.
                        </p>

                        <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                            <nav aria-label="News categories" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
                                <CategoryPill href={newsHref({ q })} active={!category} label="All" />
                                {NEWS_CATEGORIES.map((c) => (
                                    <CategoryPill
                                        key={c.value}
                                        href={newsHref({ category: c.value, q })}
                                        active={category === c.value}
                                        label={c.label}
                                        count={countFor(c.value)}
                                    />
                                ))}
                            </nav>
                            <form action="/news" method="get" className="relative w-full lg:w-72" role="search">
                                {category && <input type="hidden" name="category" value={category} />}
                                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                                <input
                                    type="search"
                                    name="q"
                                    defaultValue={q}
                                    placeholder="Search news"
                                    aria-label="Search news"
                                    className="w-full rounded-full border border-gray-200 bg-white py-2 pl-9 pr-4 text-sm text-[#101828] outline-none transition focus:border-[#ff8500] focus:ring-2 focus:ring-orange-100"
                                />
                            </form>
                        </div>
                    </div>
                </section>

                <section
                    className="mx-auto max-w-6xl px-4 py-8 transition-opacity duration-200 sm:px-6 group-has-[[data-news-pending]]/news:pointer-events-none group-has-[[data-news-pending]]/news:opacity-40"
                >
                    {q && (
                        <p className="mb-4 text-sm text-[#475467]">
                            {data.count + own.length} result{data.count + own.length === 1 ? "" : "s"} for <strong className="text-[#101828]">“{q}”</strong> ·{" "}
                            <Link href={newsHref({ category })} className="font-semibold text-[#ff8500]">
                                Clear search
                            </Link>
                        </p>
                    )}

                    {results.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-gray-200 bg-white px-6 py-16 text-center">
                            <p className="font-semibold text-[#101828]">No news here yet</p>
                            <p className="mt-1 text-sm text-[#475467]">
                                {q || category ? "Try another category or search." : "New stories are added through the day — check back soon."}
                            </p>
                        </div>
                    ) : (
                        <>
                            {showFeatured && featured && (
                                <div className="mb-6">
                                    <NewsCard article={featured} featured />
                                </div>
                            )}
                            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                                {gridArticles.map((article) => (
                                    <NewsCard key={article.id} article={article} />
                                ))}
                            </div>
                        </>
                    )}

                    {totalPages > 1 && (
                        <nav aria-label="News pages" className="mt-10 flex items-center justify-center gap-3 text-sm">
                            {page > 1 ? (
                                <NewsNavLink href={newsHref({ category, q, page: page - 1 })} className="rounded-full border border-gray-200 bg-white px-4 py-2 font-semibold text-[#101828] hover:border-orange-200 hover:text-[#ff8500]">
                                    ← Newer
                                </NewsNavLink>
                            ) : null}
                            <span className="text-[#475467]">
                                Page {page} of {totalPages}
                            </span>
                            {page < totalPages ? (
                                <NewsNavLink href={newsHref({ category, q, page: page + 1 })} className="rounded-full border border-gray-200 bg-white px-4 py-2 font-semibold text-[#101828] hover:border-orange-200 hover:text-[#ff8500]">
                                    Older →
                                </NewsNavLink>
                            ) : null}
                        </nav>
                    )}

                    <p className="mx-auto mt-10 flex max-w-2xl items-start justify-center gap-2 text-center text-xs leading-relaxed text-gray-400">
                        <Sparkles className="mt-0.5 size-3.5 shrink-0" />
                        {results.some((article) => !article.ai_generated)
                            ? "Stories written by the Solid Wealth team appear alongside AI-generated summaries of public news reports, credited to their source. They are for information only and are not investment advice."
                            : "These are AI-generated summaries of public news reports, credited to their source. They are for information only and are not investment advice."}
                    </p>
                </section>
            </main>
        </>
    );
}

function CategoryPill({ href, active, label, count }: { href: string; active: boolean; label: string; count?: number }) {
    return (
        <NewsNavLink
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
                "shrink-0 whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-semibold no-underline transition-all",
                active
                    ? "border-[#ff8500] bg-[#ff8500] text-white shadow-xs"
                    : "border-gray-200 bg-white text-[#475467] hover:border-orange-200 hover:bg-orange-50/50 hover:text-[#ff8500]",
                // The clicked pill turns orange at once while its page loads.
                "has-[[data-news-pending]]:animate-pulse has-[[data-news-pending]]:border-[#ff8500] has-[[data-news-pending]]:bg-[#ff8500] has-[[data-news-pending]]:text-white",
            )}
        >
            {label}
            {typeof count === "number" && count > 0 && (
                <span className={cn("ml-1.5 text-xs", active ? "text-white/80" : "text-gray-400")}>{count}</span>
            )}
        </NewsNavLink>
    );
}
