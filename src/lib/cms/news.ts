// Storage for news written in the admin panel. Published items are mixed into
// the backend's news feed (see mergeNewsPage in news-types.ts).

import { type FeedArticle, type NewsPost, toNewsArticle } from "@/lib/cms/news-types";
import { readStore, withStoreLock, writeStore } from "@/lib/cms/store";

const STORE = "news-posts";

interface NewsStore {
    items: NewsPost[];
}

async function loadAll(): Promise<NewsPost[]> {
    const saved = await readStore<NewsStore>(STORE);
    return saved && Array.isArray(saved.items) ? saved.items : [];
}

const byFeedOrder = (a: NewsPost, b: NewsPost) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    const aTime = a.publishedAt || a.createdAt;
    const bTime = b.publishedAt || b.createdAt;
    return aTime < bTime ? 1 : aTime > bTime ? -1 : 0;
};

// Admin views: drafts included, pinned first, then newest.
export async function getAllNews(): Promise<NewsPost[]> {
    return (await loadAll()).sort(byFeedOrder);
}

export async function getNews(id: string): Promise<NewsPost | null> {
    return (await loadAll()).find((item) => item.id === id) ?? null;
}

// Public views: published items only, in the backend's article shape.
export async function getPublishedNewsArticles(): Promise<FeedArticle[]> {
    return (await getAllNews()).filter((item) => item.status === "published").map(toNewsArticle);
}

export async function getPublishedNewsArticle(slug: string): Promise<FeedArticle | null> {
    const item = (await loadAll()).find((n) => n.slug === slug && n.status === "published");
    return item ? toNewsArticle(item) : null;
}

export class NewsSlugTakenError extends Error {}

export function upsertNews(item: NewsPost): Promise<void> {
    return withStoreLock(STORE, async () => {
        const items = await loadAll();
        if (items.some((other) => other.slug === item.slug && other.id !== item.id)) {
            throw new NewsSlugTakenError(`Another news item already uses the address /news/${item.slug}.`);
        }
        const index = items.findIndex((existing) => existing.id === item.id);
        const next = index === -1 ? [item, ...items] : items.map((existing, i) => (i === index ? item : existing));
        await writeStore<NewsStore>(STORE, { items: next });
    });
}

export function deleteNews(id: string): Promise<void> {
    return withStoreLock(STORE, async () => {
        const items = await loadAll();
        await writeStore<NewsStore>(STORE, { items: items.filter((item) => item.id !== id) });
    });
}
