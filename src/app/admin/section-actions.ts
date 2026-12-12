"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/cms/auth";
import { REVIEW_COLORS, type ContactContent, type FeaturesContent, type LinkItem, type NavigationContent, type ReviewsContent } from "@/lib/cms/sections";
import { type SectionKey, type SectionMap, saveSection } from "@/lib/cms/site-content";
import { saveFailedMessage } from "@/lib/cms/store";

// Site paths, in-page anchors, web, mail and phone links. Never javascript:.
const SAFE_HREF = /^(\/(?!\/)|#|https?:\/\/|mailto:|tel:)/i;
const SAFE_IMAGE = /^(\/(?!\/)|https:\/\/)/i;
const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

// The editors send one JSON field. Nothing about its shape is trusted: values
// are read as trimmed strings with a length limit and lists are capped.
class Reader {
    errors: Record<string, string> = {};

    text(value: unknown, key: string, max: number, required = true): string {
        const text = typeof value === "string" ? value.trim() : "";
        if (required && !text) this.errors[key] = "Required.";
        else if (text.length > max) this.errors[key] = `Keep it under ${max} characters.`;
        return text.slice(0, max);
    }

    href(value: unknown, key: string, required = true): string {
        const href = this.text(value, key, 500, required);
        if (href && !SAFE_HREF.test(href)) this.errors[key] = "Use a path like /calculators, an anchor like /#contact, or a full https:// link.";
        return href;
    }

    image(value: unknown, key: string): string {
        const src = this.text(value, key, 600);
        if (src && !SAFE_IMAGE.test(src)) this.errors[key] = "Use a full https:// link, or upload the image.";
        return src;
    }

    list(value: unknown, key: string, min: number, max: number): unknown[] {
        const items = Array.isArray(value) ? value : [];
        if (items.length < min) this.errors[key] = min === 1 ? "Add at least one." : `Needs at least ${min}.`;
        if (items.length > max) this.errors[key] = `Use at most ${max}.`;
        return items.slice(0, max);
    }

    lines(value: unknown, key: string, maxItems: number, maxLength: number): string[] {
        const items = (Array.isArray(value) ? value : []).filter((v): v is string => typeof v === "string").map((v) => v.trim()).filter(Boolean);
        if (items.length > maxItems) this.errors[key] = `Use at most ${maxItems}.`;
        if (items.some((v) => v.length > maxLength)) this.errors[key] = `Keep each one under ${maxLength} characters.`;
        return items.slice(0, maxItems);
    }

    links(value: unknown, key: string, max: number): LinkItem[] {
        return this.list(value, key, 1, max).map((item, i) => {
            const link = obj(item);
            return { label: this.text(link.label, `${key}.${i}.label`, 40), href: this.href(link.href, `${key}.${i}.href`) };
        });
    }
}

function obj(value: unknown): Record<string, unknown> {
    return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

async function readPayload(formData: FormData): Promise<Record<string, unknown> | null> {
    try {
        const parsed = JSON.parse(String(formData.get("content") ?? ""));
        return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
    }
    catch {
        return null;
    }
}

async function save<K extends SectionKey>(key: K, value: SectionMap[K], errors: Record<string, string>, paths: [string, ("page" | "layout")?][], message: string): Promise<FormState> {
    if (Object.keys(errors).length > 0) {
        return { status: "error", message: "Some fields need fixing before saving.", fieldErrors: errors };
    }
    try {
        await saveSection(key, value);
    }
    catch (error) {
        console.error(`[admin] saving ${key} failed:`, error);
        return { status: "error", message: saveFailedMessage() };
    }
    for (const [path, type] of paths) revalidatePath(path, type);
    revalidatePath("/admin", "layout");
    return { status: "success", message };
}

const UNREADABLE: FormState = { status: "error", message: "The form data was unreadable. Reload the page and try again." };

export async function saveFeaturesAction(_prev: FormState, formData: FormData): Promise<FormState> {
    await requireAdmin();
    const raw = await readPayload(formData);
    if (!raw) return UNREADABLE;
    const r = new Reader();
    const value: FeaturesContent = {
        label: r.text(raw.label, "label", 40),
        heading: r.text(raw.heading, "heading", 160),
        slides: r.list(raw.slides, "slides", 1, 6).map((item, i) => {
            const slide = obj(item);
            return {
                title: r.text(slide.title, `slides.${i}.title`, 80),
                description: r.text(slide.description, `slides.${i}.description`, 800),
                subtitle: r.text(slide.subtitle, `slides.${i}.subtitle`, 160, false),
                bullets: r.lines(slide.bullets, `slides.${i}.bullets`, 8, 80),
                image: r.image(slide.image, `slides.${i}.image`),
            };
        }),
    };
    return save("features", value, r.errors, [["/"]], "Saved. The homepage features section now shows the new content.");
}

export async function saveReviewsAction(_prev: FormState, formData: FormData): Promise<FormState> {
    await requireAdmin();
    const raw = await readPayload(formData);
    if (!raw) return UNREADABLE;
    const r = new Reader();
    const reviewsRaw = Array.isArray(raw.reviews) ? raw.reviews : [];
    if (reviewsRaw.length !== 3) r.errors.reviews = "The section needs exactly three reviews.";
    const value: ReviewsContent = {
        label: r.text(raw.label, "label", 40),
        heading: r.text(raw.heading, "heading", 160),
        reviews: reviewsRaw.slice(0, 3).map((item, i) => {
            const review = obj(item);
            const color = REVIEW_COLORS.find((c) => c.value === review.avatarColor)?.value;
            if (!color) r.errors[`reviews.${i}.avatarColor`] = "Pick a colour.";
            return {
                title: r.text(review.title, `reviews.${i}.title`, 80),
                text: r.text(review.text, `reviews.${i}.text`, 400),
                author: r.text(review.author, `reviews.${i}.author`, 60),
                role: r.text(review.role, `reviews.${i}.role`, 60, false),
                avatarColor: color ?? REVIEW_COLORS[0].value,
            };
        }),
    };
    return save("reviews", value, r.errors, [["/"]], "Saved. The homepage reviews now show the new content.");
}

export async function saveContactAction(_prev: FormState, formData: FormData): Promise<FormState> {
    await requireAdmin();
    const raw = await readPayload(formData);
    if (!raw) return UNREADABLE;
    const r = new Reader();
    const value: ContactContent = {
        label: r.text(raw.label, "label", 40),
        heading: r.text(raw.heading, "heading", 160),
        subtext: r.text(raw.subtext, "subtext", 400),
        sources: r.lines(raw.sources, "sources", 12, 30),
        thankYouHeading: r.text(raw.thankYouHeading, "thankYouHeading", 120),
        thankYouText: r.text(raw.thankYouText, "thankYouText", 500),
    };
    return save("contact", value, r.errors, [["/"]], "Saved. The homepage contact section now shows the new content.");
}

export async function saveNavigationAction(_prev: FormState, formData: FormData): Promise<FormState> {
    await requireAdmin();
    const raw = await readPayload(formData);
    if (!raw) return UNREADABLE;
    const r = new Reader();
    const social = obj(raw.social);
    const email = r.text(social.email, "social.email", 120, false).replace(/^mailto:/i, "");
    if (email && !EMAIL.test(email)) r.errors["social.email"] = "Enter an email address like hello@example.com.";
    const value: NavigationContent = {
        navLinks: r.links(raw.navLinks, "navLinks", 8),
        footerText: r.text(raw.footerText, "footerText", 400),
        footerLinks: r.links(raw.footerLinks, "footerLinks", 10),
        social: {
            linkedin: r.href(social.linkedin, "social.linkedin", false),
            facebook: r.href(social.facebook, "social.facebook", false),
            instagram: r.href(social.instagram, "social.instagram", false),
            email,
        },
        copyright: r.text(raw.copyright, "copyright", 120),
    };
    // Navigation is on every page, so every page is refreshed.
    return save("navigation", value, r.errors, [["/", "layout"]], "Saved. Every page now shows the new navigation and footer.");
}
