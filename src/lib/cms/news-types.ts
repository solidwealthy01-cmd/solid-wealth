// News items written in the admin panel. No server imports, so the editor can
// use the same type and option lists the save action checks against.

import type { MarketStory } from "@/lib/live-news";

export type NewsCategory = MarketStory["category"];
export type NewsSentiment = MarketStory["sentiment"];

export interface NewsPost {
    id: string;
    title: string;
    summary: string;
    // Where "Read full story" goes: a /blog/... post on this site or an outside
    // source. Blank hides the link.
    url: string;
    source: string;
    image: string;
    tag: string;
    category: NewsCategory;
    sentiment: NewsSentiment;
    sentimentLabel: string;
    publishedAt: string; // YYYY-MM-DD
    pinned: boolean;
    status: "published" | "draft";
    createdAt: string;
    updatedAt: string;
}

export const NEWS_CATEGORIES: { value: NewsCategory; label: string }[] = [
    { value: "markets", label: "Markets (Nifty / Sensex)" },
    { value: "mutual_funds", label: "Mutual Funds" },
    { value: "bonds", label: "Bonds" },
    { value: "ipo", label: "IPOs" },
    { value: "nri_tax", label: "NRI & Tax" },
];

export const NEWS_SENTIMENTS: { value: NewsSentiment; label: string }[] = [
    { value: "neutral", label: "Neutral" },
    { value: "bullish", label: "Bullish" },
    { value: "bearish", label: "Bearish" },
    { value: "educational", label: "Educational" },
];

export function defaultTag(category: NewsCategory): string {
    return { markets: "MARKETS", mutual_funds: "MUTUAL FUNDS", bonds: "BONDS", ipo: "IPO", nri_tax: "NRI TAX" }[category];
}

export function defaultSentimentLabel(sentiment: NewsSentiment): string {
    return NEWS_SENTIMENTS.find((s) => s.value === sentiment)?.label ?? "Neutral";
}

export function emptyNewsPost(today: string): NewsPost {
    return {
        id: "",
        title: "",
        summary: "",
        url: "",
        source: "Solid Wealth",
        image: "",
        tag: "",
        category: "markets",
        sentiment: "neutral",
        sentimentLabel: "",
        publishedAt: today,
        pinned: false,
        status: "published",
        createdAt: "",
        updatedAt: "",
    };
}
