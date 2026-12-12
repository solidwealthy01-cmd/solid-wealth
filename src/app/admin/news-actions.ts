"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/cms/auth";
import { NewsSlugTakenError, deleteNews, getNews, upsertNews } from "@/lib/cms/news";
import type { NewsPost } from "@/lib/cms/news-types";
import { splitLines, splitParagraphs } from "@/lib/cms/post-input";
import { NEWS_CATEGORIES, getNewsArticle } from "@/lib/news";
import { saveFailedMessage } from "@/lib/cms/store";

const ID = /^[a-f0-9]{12}$/;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SAFE_IMAGE = /^(\/(?!\/)|https:\/\/)/i;

function str(value: unknown, max: number): string {
    return typeof value === "string" ? value.trim().slice(0, max + 1) : "";
}

function refreshNews(slugs: string[]) {
    // "layout" covers /news and every /news/<slug> page.
    revalidatePath("/news", "layout");
    for (const slug of slugs) revalidatePath(`/news/${slug}`);
    revalidatePath("/blog");
    revalidatePath("/sitemap.xml");
    revalidatePath("/admin", "layout");
}

// The backend's stories share the /news/<slug> addresses. An admin item would
// hide a backend story with the same address, so that is refused. If the
// backend cannot be reached the check is skipped rather than blocking a save.
async function backendHasSlug(slug: string): Promise<boolean> {
    try {
        return (await getNewsArticle(slug)) !== null;
    }
    catch {
        return false;
    }
}

export async function saveNewsAction(_prev: FormState, formData: FormData): Promise<FormState> {
    await requireAdmin();

    let raw: Record<string, unknown>;
    try {
        raw = JSON.parse(String(formData.get("news") ?? ""));
        if (!raw || typeof raw !== "object") throw new Error("not an object");
    }
    catch {
        return { status: "error", message: "The form data was unreadable. Reload the page and try again." };
    }

    const existingId = typeof raw.id === "string" && raw.id ? raw.id : null;
    if (existingId && !ID.test(existingId)) return { status: "error", message: "Unknown news item. Reload the page." };
    const existing = existingId ? await getNews(existingId) : null;
    if (existingId && !existing) {
        return { status: "error", message: "This item was deleted while you were editing it. Copy your text before leaving the page." };
    }

    const errors: Record<string, string> = {};
    const field = (key: string, max: number, required: boolean) => {
        const value = str(raw[key], max);
        if (required && !value) errors[key] = "Required.";
        else if (value.length > max) errors[key] = `Keep it under ${max} characters.`;
        return value;
    };

    const title = field("title", 200, true);
    const slug = field("slug", 100, true);
    const summary = field("summary", 600, true);
    const bodyText = field("body", 20000, false);
    const keyPoints = splitLines(field("keyPoints", 3000, false));
    const investorImpact = field("investorImpact", 1000, false);
    const source = field("source", 80, false);
    const image = field("image", 600, false);
    const imageCredit = field("imageCredit", 120, false);

    if (slug && !SLUG.test(slug)) errors.slug = "Use lowercase letters, numbers and single hyphens, e.g. rbi-holds-rates.";
    if (keyPoints.length > 10) errors.keyPoints = "Use at most 10 key points.";
    if (keyPoints.some((p) => p.length > 300)) errors.keyPoints = "Keep each key point under 300 characters.";
    if (image && !SAFE_IMAGE.test(image)) errors.image = "Use a full https:// link, or upload the image.";
    const category = NEWS_CATEGORIES.find((c) => c.value === raw.category)?.value;
    if (!category) errors.category = "Pick a category.";

    if (!errors.slug && slug && slug !== existing?.slug && (await backendHasSlug(slug))) {
        errors.slug = "A news story from the backend already uses this address. Pick another.";
    }

    if (Object.keys(errors).length > 0) {
        return { status: "error", message: "Some fields need fixing before saving.", fieldErrors: errors };
    }

    const now = new Date().toISOString();
    const status: NewsPost["status"] = raw.status === "draft" ? "draft" : "published";
    const item: NewsPost = {
        id: existing?.id ?? randomBytes(6).toString("hex"),
        slug,
        title,
        summary,
        body: splitParagraphs(bodyText),
        keyPoints,
        investorImpact,
        category: category!,
        source: source || "Solid Wealth",
        image,
        imageCredit,
        // Stamped the first time the item goes live, so it enters the feed as new.
        publishedAt: existing?.publishedAt || (status === "published" ? now : ""),
        pinned: raw.pinned === true,
        status,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
    };

    try {
        await upsertNews(item);
    }
    catch (error) {
        if (error instanceof NewsSlugTakenError) {
            return { status: "error", message: error.message, fieldErrors: { slug: "Already used by another news item." } };
        }
        console.error("[admin] saving news failed:", error);
        return { status: "error", message: saveFailedMessage() };
    }

    refreshNews([item.slug, ...(existing && existing.slug !== item.slug ? [existing.slug] : [])]);
    if (!existing) redirect(`/admin/news/${item.id}?saved=1`);
    return {
        status: "success",
        message: item.status === "published" ? `Saved. It is live at /news/${item.slug} and in the news feeds.` : "Saved as a draft. It is not visible on the site.",
    };
}

export async function deleteNewsAction(formData: FormData): Promise<void> {
    await requireAdmin();
    const id = String(formData.get("id") ?? "");
    if (!ID.test(id)) return;
    const existing = await getNews(id);
    await deleteNews(id);
    refreshNews(existing ? [existing.slug] : []);
    redirect("/admin/news");
}
