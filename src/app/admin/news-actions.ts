"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/cms/auth";
import { deleteNews, getNews, upsertNews } from "@/lib/cms/news";
import { NEWS_CATEGORIES, NEWS_SENTIMENTS, type NewsPost } from "@/lib/cms/news-types";

const ID = /^[a-f0-9]{12}$/;
const SAFE_IMAGE = /^(\/(?!\/)|https:\/\/)/i;
// Story links may also be plain http: plenty of news sites still serve it.
const SAFE_LINK = /^(\/(?!\/)|https?:\/\/)/i;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function str(value: unknown, max: number): string {
    return typeof value === "string" ? value.trim().slice(0, max + 1) : "";
}

function refreshNews() {
    // The feed is read through /api/news on every visit, so only the admin
    // views have anything cached.
    revalidatePath("/admin", "layout");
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

    const errors: Record<string, string> = {};
    const field = (key: string, max: number, required: boolean) => {
        const value = str(raw[key], max);
        if (required && !value) errors[key] = "Required.";
        else if (value.length > max) errors[key] = `Keep it under ${max} characters.`;
        return value;
    };

    const existingId = typeof raw.id === "string" && raw.id ? raw.id : null;
    if (existingId && !ID.test(existingId)) return { status: "error", message: "Unknown news item. Reload the page." };
    const existing = existingId ? await getNews(existingId) : null;
    if (existingId && !existing) {
        return { status: "error", message: "This item was deleted while you were editing it. Copy your text before leaving the page." };
    }

    const title = field("title", 200, true);
    const summary = field("summary", 600, true);
    const url = field("url", 600, false);
    const source = field("source", 80, false);
    const image = field("image", 600, false);
    const tag = field("tag", 30, false);
    const sentimentLabel = field("sentimentLabel", 40, false);
    const publishedAt = field("publishedAt", 10, true);

    if (url && !SAFE_LINK.test(url)) errors.url = "Use a site path like /blog/my-post or a full https:// link.";
    if (image && !SAFE_IMAGE.test(image)) errors.image = "Use a full https:// link, or upload the image.";
    if (publishedAt && (!ISO_DATE.test(publishedAt) || Number.isNaN(Date.parse(publishedAt)))) errors.publishedAt = "Pick a date.";
    const category = NEWS_CATEGORIES.find((c) => c.value === raw.category)?.value;
    if (!category) errors.category = "Pick a category.";
    const sentiment = NEWS_SENTIMENTS.find((s) => s.value === raw.sentiment)?.value;
    if (!sentiment) errors.sentiment = "Pick a sentiment.";

    if (Object.keys(errors).length > 0) {
        return { status: "error", message: "Some fields need fixing before saving.", fieldErrors: errors };
    }

    const now = new Date().toISOString();
    const item: NewsPost = {
        id: existing?.id ?? randomBytes(6).toString("hex"),
        title,
        summary,
        url,
        source: source || "Solid Wealth",
        image,
        tag: tag.toUpperCase(),
        category: category!,
        sentiment: sentiment!,
        sentimentLabel,
        publishedAt,
        pinned: raw.pinned === true,
        status: raw.status === "draft" ? "draft" : "published",
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
    };

    try {
        await upsertNews(item);
    }
    catch (error) {
        console.error("[admin] saving news failed:", error);
        return { status: "error", message: "Could not save. Check that the server can write to its data folder." };
    }

    refreshNews();
    if (!existing) redirect(`/admin/news/${item.id}?saved=1`);
    return {
        status: "success",
        message: item.status === "published" ? "Saved. It is live in the blog page's news feed." : "Saved as a draft. It is not visible on the site.",
    };
}

export async function deleteNewsAction(formData: FormData): Promise<void> {
    await requireAdmin();
    const id = String(formData.get("id") ?? "");
    if (!ID.test(id)) return;
    await deleteNews(id);
    refreshNews();
    redirect("/admin/news");
}
