// News items written in the admin panel. They are shown in the blog page's
// news feed ahead of the stories pulled from NewsAPI: pinned items first, then
// newest first.

import type { MarketStory } from "@/lib/live-news";
import type { NewsCategory, NewsPost } from "@/lib/cms/news-types";
import { defaultSentimentLabel, defaultTag } from "@/lib/cms/news-types";
import { readStore, withStoreLock, writeStore } from "@/lib/cms/store";

const STORE = "news";

interface NewsStore {
    items: NewsPost[];
}

async function loadAll(): Promise<NewsPost[]> {
    const saved = await readStore<NewsStore>(STORE);
    return saved && Array.isArray(saved.items) ? saved.items : [];
}

function byFeedOrder(a: NewsPost, b: NewsPost): number {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    if (a.publishedAt !== b.publishedAt) return a.publishedAt < b.publishedAt ? 1 : -1;
    return a.createdAt < b.createdAt ? 1 : -1;
}

export async function getAllNews(): Promise<NewsPost[]> {
    return (await loadAll()).sort(byFeedOrder);
}

export async function getNews(id: string): Promise<NewsPost | null> {
    return (await loadAll()).find((item) => item.id === id) ?? null;
}

// The blog page's topic buttons send these exact queries to /api/news. Each
// maps onto a category; any other query falls back to matching words.
const QUERY_CATEGORY: Record<string, NewsCategory> = {
    "mutual funds": "mutual_funds",
    "corporate bonds": "bonds",
    "nifty sensex": "markets",
    ipo: "ipo",
};

function matchesQuery(item: NewsPost, query: string | undefined): boolean {
    const q = query?.trim().toLowerCase();
    if (!q) return true;
    const category = QUERY_CATEGORY[q];
    if (category) return item.category === category;
    const text = `${item.title} ${item.summary} ${item.tag}`.toLowerCase();
    return q.split(/\s+/).some((word) => text.includes(word));
}

function toMarketStory(item: NewsPost): MarketStory {
    return {
        id: `own-${item.id}`,
        title: item.title,
        summary: item.summary,
        source: item.source || "Solid Wealth",
        url: item.url,
        image: item.image || undefined,
        publishedAt: new Date(`${item.publishedAt}T09:00:00+05:30`).toISOString(),
        category: item.category,
        sentiment: item.sentiment,
        sentimentLabel: item.sentimentLabel || defaultSentimentLabel(item.sentiment),
        tag: item.tag || defaultTag(item.category),
    };
}

export async function getPublishedNewsStories(query?: string): Promise<MarketStory[]> {
    return (await getAllNews())
        .filter((item) => item.status === "published" && matchesQuery(item, query))
        .map(toMarketStory);
}

export function upsertNews(item: NewsPost): Promise<void> {
    return withStoreLock(STORE, async () => {
        const items = await loadAll();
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
