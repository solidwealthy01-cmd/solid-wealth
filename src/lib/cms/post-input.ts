// The shape the admin post editor works with, and conversion to and from a
// stored BlogArticle. No server imports: the editor and the action share it.
//
// Paragraphs are edited as one text box (blank line between paragraphs) and
// bullets as one line each, which is how people write; they are split into the
// arrays the article page renders on save.

import type { BlogArticle, BlogCategorySlug } from "@/lib/blog-data";

export interface PostSectionInput {
    heading: string;
    body: string;
    bullets: string;
}

export interface PostInput {
    originalId: string | null;
    id: string;
    title: string;
    summary: string;
    status: "published" | "draft";
    publishedAt: string; // YYYY-MM-DD
    readTime: string; // blank = worked out from the length
    categorySlug: BlogCategorySlug;
    tags: string;
    image: string;
    author: { name: string; role: string; avatar: string };
    content: PostSectionInput[];
    faqs: { question: string; answer: string }[];
    relatedPostIds: string[];
}

// Today's date in India, as YYYY-MM-DD.
export function todayIst(): string {
    return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

// "25 September 2026" -> "2026-09-25", for posts that predate publishedAt.
function displayDateToIso(display: string): string {
    const parsed = new Date(`${display} 12:00 UTC`);
    return Number.isNaN(parsed.getTime()) ? todayIst() : parsed.toISOString().slice(0, 10);
}

// "2026-09-25" -> "25 September 2026", the format the site already shows.
export function isoToDisplayDate(iso: string): string {
    return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

export function slugify(text: string): string {
    return text
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[̀-ͯ]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 80)
        .replace(/-+$/, "");
}

export function emptyPostInput(): PostInput {
    return {
        originalId: null,
        id: "",
        title: "",
        summary: "",
        status: "draft",
        publishedAt: todayIst(),
        readTime: "",
        categorySlug: "mutual-funds",
        tags: "",
        image: "",
        author: { name: "Solid Wealth Editorial Desk", role: "Research Team", avatar: "" },
        content: [{ heading: "Introduction", body: "", bullets: "" }],
        faqs: [],
        relatedPostIds: [],
    };
}

export function articleToInput(article: BlogArticle): PostInput {
    return {
        originalId: article.id,
        id: article.id,
        title: article.title,
        summary: article.summary,
        status: article.status ?? "published",
        publishedAt: article.publishedAt ?? displayDateToIso(article.date),
        readTime: article.readTime,
        categorySlug: article.categorySlug === "all" ? "news" : article.categorySlug,
        tags: article.tags.join(", "),
        image: article.image,
        author: { name: article.author.name, role: article.author.role, avatar: article.author.avatar },
        content: article.content.map((section) => ({
            heading: section.heading,
            body: section.body.join("\n\n"),
            bullets: (section.bullets ?? []).join("\n"),
        })),
        faqs: (article.faqs ?? []).map((faq) => ({ question: faq.question, answer: faq.answer })),
        relatedPostIds: article.relatedPostIds,
    };
}

export function splitParagraphs(text: string): string[] {
    return text.split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean);
}

export function splitLines(text: string): string[] {
    return text.split("\n").map((line) => line.replace(/^\s*[-*•]\s+/, "").trim()).filter(Boolean);
}

// Roughly 200 words a minute, the pace the seeded posts were labelled with.
export function estimateReadTime(input: Pick<PostInput, "summary" | "content" | "faqs">): string {
    const text = [
        input.summary,
        ...input.content.flatMap((s) => [s.heading, s.body, s.bullets]),
        ...input.faqs.flatMap((f) => [f.question, f.answer]),
    ].join(" ");
    const words = text.split(/\s+/).filter(Boolean).length;
    return `${Math.max(1, Math.round(words / 200))} min read`;
}
