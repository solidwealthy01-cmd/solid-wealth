// Market news from the backend's /api/news/ endpoints: short, original briefs
// written from public news headlines. The site shows them in full and never
// links out to the source; the source is credited by name only.

import { API_BASE_URL } from "@/lib/api-config";

export type NewsCategory = "markets" | "mutual_funds" | "economy" | "personal_finance" | "commodities";

export interface NewsArticle {
    id: number;
    slug: string;
    title: string;
    summary: string;
    /** The full article, 2-4 paragraphs. Empty for briefs written before it existed. */
    body: string[];
    key_points: string[];
    investor_impact: string;
    category: NewsCategory;
    category_label: string;
    source_name: string;
    source_published_at: string;
    published_at: string;
    image_url: string;
    image_credit: string;
    image_credit_url: string;
    ai_generated: boolean;
}

export interface NewsPage {
    count: number;
    next: string | null;
    previous: string | null;
    results: NewsArticle[];
}

export interface NewsCategoryCount {
    value: NewsCategory;
    label: string;
    count: number;
}

export const NEWS_CATEGORIES: { value: NewsCategory; label: string }[] = [
    { value: "markets", label: "Markets" },
    { value: "mutual_funds", label: "Mutual Funds" },
    { value: "economy", label: "Economy" },
    { value: "personal_finance", label: "Personal Finance" },
    { value: "commodities", label: "Commodities" },
];

// One featured story plus 12 in the grid: full rows of 3 (desktop) and 2 (tablet).
export const NEWS_PAGE_SIZE = 13;

// The backend writes news three times a day, so a few minutes of caching keeps
// pages fast without showing anything noticeably stale.
const REVALIDATE_SECONDS = 300;

const EMPTY_PAGE: NewsPage = { count: 0, next: null, previous: null, results: [] };

export function isNewsCategory(value: string | undefined): value is NewsCategory {
    return NEWS_CATEGORIES.some((category) => category.value === value);
}

interface NewsQuery {
    category?: NewsCategory;
    search?: string;
    page?: number;
    pageSize?: number;
}

export function newsListUrl({ category, search, page = 1, pageSize = NEWS_PAGE_SIZE }: NewsQuery): string {
    const params = new URLSearchParams({ page: String(page), page_size: String(pageSize) });
    if (category) params.set("category", category);
    if (search) params.set("search", search);
    return `${API_BASE_URL}/api/news/?${params}`;
}

// A failed list request shows an empty state rather than breaking the page.
export async function getNewsPage(query: NewsQuery = {}): Promise<NewsPage> {
    if (!API_BASE_URL && typeof window === "undefined") return EMPTY_PAGE;
    try {
        const res = await fetch(newsListUrl(query), { next: { revalidate: REVALIDATE_SECONDS } });
        // DRF answers an out-of-range page with 404; treat it as "no more news".
        if (!res.ok) return EMPTY_PAGE;
        return (await res.json()) as NewsPage;
    } catch (error) {
        console.error("Failed to load news list:", error);
        return EMPTY_PAGE;
    }
}

// null means the article does not exist (or is hidden). Any other failure
// throws, so a cached copy of the page is kept instead of replaced by an error.
export async function getNewsArticle(slug: string): Promise<NewsArticle | null> {
    if (!API_BASE_URL && typeof window === "undefined") return null;
    const res = await fetch(`${API_BASE_URL}/api/news/${encodeURIComponent(slug)}/`, {
        next: { revalidate: REVALIDATE_SECONDS },
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`News article request failed: ${res.status}`);
    return (await res.json()) as NewsArticle;
}

export async function getNewsCategories(): Promise<NewsCategoryCount[]> {
    if (!API_BASE_URL && typeof window === "undefined") return [];
    try {
        const res = await fetch(`${API_BASE_URL}/api/news/categories/`, {
            next: { revalidate: REVALIDATE_SECONDS },
        });
        if (!res.ok) return [];
        return (await res.json()) as NewsCategoryCount[];
    } catch (error) {
        console.error("Failed to load news categories:", error);
        return [];
    }
}

export function timeAgo(iso: string, now: number = Date.now()): string {
    const minutes = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
    if (minutes < 1) return "just now";
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.round(hours / 24);
    if (days < 7) return `${days}d ago`;
    return formatNewsDate(iso);
}

export function formatNewsDate(iso: string): string {
    return new Date(iso).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Kolkata",
    });
}

export function formatNewsDateTime(iso: string): string {
    const formatted = new Date(iso).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
        timeZone: "Asia/Kolkata",
    });
    return `${formatted} IST`;
}
