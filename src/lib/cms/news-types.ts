// News written in the admin panel, and how it is mixed into the backend's news
// feed. No server imports, so the editor and the blog page's feed (which runs
// in the browser) share the same code as the server pages.
//
// Admin items are turned into the backend's NewsArticle shape, so the news
// cards and the /news/<slug> page show them without special cases.

import { NEWS_CATEGORIES, type NewsArticle, type NewsCategory } from "@/lib/news";

export interface NewsPost {
    id: string; // internal, 12 hex characters
    slug: string; // the story lives at /news/<slug>
    title: string;
    summary: string;
    body: string[];
    keyPoints: string[];
    investorImpact: string;
    category: NewsCategory;
    source: string;
    image: string;
    imageCredit: string;
    // Set when the item is first published, so a draft published days later
    // still enters the feed as new.
    publishedAt: string;
    pinned: boolean;
    status: "published" | "draft";
    createdAt: string;
    updatedAt: string;
}

// What the editor works with: paragraphs and key points as plain text.
export interface NewsDraft {
    id: string;
    slug: string;
    title: string;
    summary: string;
    body: string;
    keyPoints: string;
    investorImpact: string;
    category: NewsCategory;
    source: string;
    image: string;
    imageCredit: string;
    pinned: boolean;
    status: "published" | "draft";
}

export function emptyNewsDraft(): NewsDraft {
    return {
        id: "",
        slug: "",
        title: "",
        summary: "",
        body: "",
        keyPoints: "",
        investorImpact: "",
        category: "markets",
        source: "Solid Wealth",
        image: "",
        imageCredit: "",
        pinned: false,
        status: "published",
    };
}

export function postToDraft(post: NewsPost): NewsDraft {
    return {
        id: post.id,
        slug: post.slug,
        title: post.title,
        summary: post.summary,
        body: post.body.join("\n\n"),
        keyPoints: post.keyPoints.join("\n"),
        investorImpact: post.investorImpact,
        category: post.category,
        source: post.source,
        image: post.image,
        imageCredit: post.imageCredit,
        pinned: post.pinned,
        status: post.status,
    };
}

export function categoryLabel(category: NewsCategory): string {
    return NEWS_CATEGORIES.find((c) => c.value === category)?.label ?? category;
}

// Backend ids are positive; admin items get negative ones so React keys and
// any id comparison never collide.
function numericId(id: string): number {
    return -(Number.parseInt(id.slice(0, 8), 16) + 1);
}

// Pinned admin items carry this so the feed can keep them on top.
export type FeedArticle = NewsArticle & { pinned?: boolean };

export function toNewsArticle(post: Pick<NewsPost, "id" | "slug" | "title" | "summary" | "body" | "keyPoints" | "investorImpact" | "category" | "source" | "image" | "imageCredit" | "publishedAt" | "pinned">): FeedArticle {
    return {
        id: numericId(post.id || "0"),
        slug: post.slug,
        title: post.title,
        summary: post.summary,
        body: post.body,
        key_points: post.keyPoints,
        investor_impact: post.investorImpact,
        category: post.category,
        category_label: categoryLabel(post.category),
        source_name: post.source || "Solid Wealth",
        source_published_at: post.publishedAt,
        published_at: post.publishedAt,
        image_url: post.image,
        image_credit: post.imageCredit,
        image_credit_url: "",
        ai_generated: false,
        pinned: post.pinned,
    };
}

export function filterNews(items: FeedArticle[], { category, search }: { category?: NewsCategory; search?: string }): FeedArticle[] {
    const q = search?.trim().toLowerCase();
    return items.filter((item) => {
        if (category && item.category !== category) return false;
        if (!q) return true;
        return [item.title, item.summary, ...item.body, ...item.key_points].join(" ").toLowerCase().includes(q);
    });
}

const newestFirst = (a: NewsArticle, b: NewsArticle) => (a.published_at < b.published_at ? 1 : a.published_at > b.published_at ? -1 : 0);

// One page of the feed: the backend's page with the admin items that belong on
// it by date. Pinned admin items lead page 1. An unpinned item belongs to the
// page whose date range covers it: newer than this page's oldest story and no
// newer than the previous page's oldest (`newerThan`). Anything older than
// the backend's last page lands on the last page, and if the backend is down
// or empty every admin item shows on page 1.
export function mergeNewsPage(
    admin: FeedArticle[],
    backend: NewsArticle[],
    { page, isLastPage, newerThan }: { page: number; isLastPage: boolean; newerThan?: string },
): FeedArticle[] {
    const pinned = page === 1 ? admin.filter((a) => a.pinned).sort(newestFirst) : [];
    const oldestHere = backend.length > 0 ? backend.reduce((min, b) => (b.published_at < min ? b.published_at : min), backend[0].published_at) : null;
    const lower = isLastPage || oldestHere === null ? null : oldestHere;
    // Past page 1 without the previous page's date, the range is unknown; showing
    // nothing beats repeating items that page 1 already showed.
    const upper = page === 1 ? null : newerThan ?? "";
    const dated = admin.filter((a) => !a.pinned && (lower === null || a.published_at > lower) && (upper === null || a.published_at <= upper));
    return [...pinned, ...[...dated, ...backend].sort(newestFirst)];
}
