"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/cms/auth";
import { PostIdTakenError, deletePost, getAllPosts, getPost, upsertPost } from "@/lib/cms/blog";
import { BLOG_CATEGORIES, type BlogArticle } from "@/lib/blog-data";
import { estimateReadTime, isoToDisplayDate, splitLines, splitParagraphs } from "@/lib/cms/post-input";
import { saveFailedMessage } from "@/lib/cms/store";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// Site paths or full https links only; anything else (data:, javascript:,
// plain http) is refused before it reaches a public page.
const SAFE_IMAGE = /^(\/(?!\/)|https:\/\/)/i;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const LIMITS = { sections: 60, bullets: 100, faqs: 40, tags: 15, related: 6 };

function refreshBlog(ids: string[]) {
    // "layout" refreshes /blog and every page under it (posts and share images).
    revalidatePath("/blog", "layout");
    revalidatePath("/sitemap.xml");
    revalidatePath("/admin", "layout");
    for (const id of ids) revalidatePath(`/blog/${id}`);
}

// The payload is JSON from the browser, so nothing about its shape is trusted:
// every field is read as a string with a length limit, arrays are capped.
function str(value: unknown, max: number): string {
    return typeof value === "string" ? value.trim().slice(0, max + 1) : "";
}
function arr(value: unknown, max: number): unknown[] {
    return Array.isArray(value) ? value.slice(0, max) : [];
}

export async function savePostAction(_prev: FormState, formData: FormData): Promise<FormState> {
    await requireAdmin();

    let raw: Record<string, unknown>;
    try {
        raw = JSON.parse(String(formData.get("post") ?? ""));
        if (!raw || typeof raw !== "object") throw new Error("not an object");
    }
    catch {
        return { status: "error", message: "The form data was unreadable. Reload the page and try again." };
    }

    const errors: Record<string, string> = {};
    const need = (key: string, value: string, max: number) => {
        if (!value) errors[key] = "Required.";
        else if (value.length > max) errors[key] = `Keep it under ${max} characters.`;
    };

    const originalId = typeof raw.originalId === "string" && raw.originalId ? raw.originalId : null;
    const input = {
        id: str(raw.id, 100),
        title: str(raw.title, 200),
        summary: str(raw.summary, 600),
        status: raw.status === "published" ? "published" : "draft",
        publishedAt: str(raw.publishedAt, 10),
        readTime: str(raw.readTime, 30),
        categorySlug: str(raw.categorySlug, 40),
        tags: str(raw.tags, 600),
        image: str(raw.image, 600),
        author: raw.author && typeof raw.author === "object" ? (raw.author as Record<string, unknown>) : {},
    } as const;

    need("title", input.title, 200);
    need("summary", input.summary, 600);
    if (!input.id) errors.id = "Required.";
    else if (!SLUG.test(input.id) || input.id.length > 100) errors.id = "Use lowercase letters, numbers and single hyphens, e.g. sip-guide-2026.";
    else if (input.id === "new") errors.id = "\"new\" is reserved. Pick another address.";
    if (!ISO_DATE.test(input.publishedAt) || Number.isNaN(Date.parse(input.publishedAt))) errors.publishedAt = "Pick a date.";
    const category = BLOG_CATEGORIES.find((c) => c.slug === input.categorySlug);
    if (!category) errors.categorySlug = "Pick a category.";
    need("image", input.image, 500);
    if (input.image && !SAFE_IMAGE.test(input.image)) errors.image = "Use a full https:// link, or upload the image.";
    const authorName = str(input.author.name, 80);
    const authorRole = str(input.author.role, 80);
    const authorAvatar = str(input.author.avatar, 500);
    need("author.name", authorName, 80);
    if (authorRole.length > 80) errors["author.role"] = "Keep it under 80 characters.";
    if (authorAvatar && !SAFE_IMAGE.test(authorAvatar)) errors["author.avatar"] = "Use a full https:// link, or upload the image.";

    const tags = [...new Set(input.tags.split(",").map((t) => t.trim()).filter(Boolean))];
    if (tags.length > LIMITS.tags) errors.tags = `Use at most ${LIMITS.tags} tags.`;
    if (tags.some((t) => t.length > 40)) errors.tags = "Each tag must be under 40 characters.";

    const sectionsRaw = arr(raw.content, LIMITS.sections + 1);
    if (sectionsRaw.length === 0) errors.content = "Add at least one section.";
    if (sectionsRaw.length > LIMITS.sections) errors.content = `Use at most ${LIMITS.sections} sections.`;
    const content: BlogArticle["content"] = sectionsRaw.slice(0, LIMITS.sections).map((value, i) => {
        const section = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
        const heading = str(section.heading, 200);
        const body = splitParagraphs(str(section.body, 30000));
        const bullets = splitLines(str(section.bullets, 20000));
        if (heading.length > 200) errors[`content.${i}.heading`] = "Keep it under 200 characters.";
        if (str(section.body, 30000).length > 30000) errors[`content.${i}.body`] = "This section is too long; split it into two.";
        if (bullets.length > LIMITS.bullets) errors[`content.${i}.bullets`] = `Use at most ${LIMITS.bullets} bullet points.`;
        if (!heading && body.length === 0 && bullets.length === 0) errors[`content.${i}.body`] = "This section is empty. Add text or remove it.";
        return bullets.length > 0 ? { heading, body, bullets } : { heading, body };
    });

    const faqsRaw = arr(raw.faqs, LIMITS.faqs + 1);
    if (faqsRaw.length > LIMITS.faqs) errors.faqs = `Use at most ${LIMITS.faqs} questions.`;
    const faqs = faqsRaw.slice(0, LIMITS.faqs).map((value, i) => {
        const faq = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
        const question = str(faq.question, 300);
        const answer = str(faq.answer, 3000);
        if (!question || !answer) errors[`faqs.${i}`] = "Fill in both the question and the answer, or remove it.";
        else if (question.length > 300 || answer.length > 3000) errors[`faqs.${i}`] = "Question under 300 characters, answer under 3000.";
        return { question, answer };
    });

    const allPosts = await getAllPosts();
    const knownIds = new Set(allPosts.map((p) => p.id));
    const relatedPostIds = arr(raw.relatedPostIds, LIMITS.related)
        .filter((v): v is string => typeof v === "string" && knownIds.has(v) && v !== originalId && v !== input.id);

    if (originalId && !knownIds.has(originalId)) {
        return { status: "error", message: "This post was deleted while you were editing it. Copy your text before leaving the page." };
    }

    if (Object.keys(errors).length > 0) {
        return { status: "error", message: "Some fields need fixing before saving.", fieldErrors: errors };
    }

    const existing = originalId ? await getPost(originalId) : null;
    const readTime = input.readTime || estimateReadTime({
        summary: input.summary,
        content: sectionsRaw.map((s) => {
            const section = s && typeof s === "object" ? (s as Record<string, unknown>) : {};
            return { heading: str(section.heading, 200), body: str(section.body, 30000), bullets: str(section.bullets, 20000) };
        }),
        faqs,
    });

    // Charts and figures are not editable in the panel yet. Keep each section's
    // blocks with the section of the same heading, or failing that the section
    // in the same position, so editing the text never drops them.
    if (existing) {
        const byHeading = new Map(existing.content.filter((s) => s.blocks?.length && s.heading).map((s) => [s.heading, s.blocks!]));
        const used = new Set<number>();
        content.forEach((section, i) => {
            const match = byHeading.get(section.heading);
            const fallback = existing.content[i];
            const blocks = match ?? (fallback?.blocks?.length && !byHeading.has(fallback.heading) ? fallback.blocks : undefined);
            if (!blocks) return;
            const from = existing.content.findIndex((s) => s.blocks === blocks);
            if (used.has(from)) return;
            used.add(from);
            section.blocks = blocks;
        });
    }

    const post: BlogArticle = {
        id: input.id,
        title: input.title,
        summary: input.summary,
        date: isoToDisplayDate(input.publishedAt),
        publishedAt: input.publishedAt,
        updatedAt: new Date().toISOString(),
        readTime,
        category: category!.label,
        categorySlug: category!.slug,
        image: input.image,
        author: { name: authorName, role: authorRole, avatar: authorAvatar || "/logo.png" },
        tags,
        content,
        // Not editable in the panel yet; carried over so saving never drops it.
        ...(existing?.comparisonTable ? { comparisonTable: existing.comparisonTable } : {}),
        ...(existing?.sources?.length ? { sources: existing.sources } : {}),
        ...(faqs.length > 0 ? { faqs } : {}),
        relatedPostIds,
        status: input.status as BlogArticle["status"],
    };

    try {
        await upsertPost(post, originalId);
    }
    catch (error) {
        if (error instanceof PostIdTakenError) {
            return { status: "error", message: error.message, fieldErrors: { id: "Already used by another post." } };
        }
        console.error("[admin] saving post failed:", error);
        return { status: "error", message: saveFailedMessage() };
    }

    refreshBlog([post.id, ...(originalId && originalId !== post.id ? [originalId] : [])]);

    // A new post, or one whose address changed, now lives at a different URL.
    if (originalId !== post.id) redirect(`/admin/blog/${post.id}?saved=1`);
    return {
        status: "success",
        message: post.status === "published" ? "Saved. The post is live on the blog." : "Saved as a draft. It is not visible on the site.",
    };
}

export async function deletePostAction(formData: FormData): Promise<void> {
    await requireAdmin();
    const id = String(formData.get("id") ?? "");
    if (!SLUG.test(id)) return;
    await deletePost(id);
    refreshBlog([id]);
    redirect("/admin/blog");
}
