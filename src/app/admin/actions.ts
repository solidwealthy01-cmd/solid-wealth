"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logIn, logOut, requireAdmin } from "@/lib/cms/auth";
import { type HeroContent, saveHero } from "@/lib/cms/site-content";
import { saveFailedMessage } from "@/lib/cms/store";

export type FormState = {
    status: "idle" | "success" | "error";
    message?: string;
    fieldErrors?: Record<string, string>;
};

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
    const result = await logIn(String(formData.get("password") ?? ""));
    if (!result.ok) return { status: "error", message: result.error };
    redirect("/admin");
}

export async function logoutAction(): Promise<void> {
    await logOut();
    redirect("/admin/login");
}

// Only links a visitor can safely follow: site paths, in-page anchors, web,
// mail and phone links. Anything else (javascript: in particular) is refused.
const SAFE_HREF = /^(\/(?!\/)|#|https?:\/\/|mailto:|tel:)/i;

function readFields(formData: FormData) {
    const fieldErrors: Record<string, string> = {};
    const text = (name: string, max: number, required = true): string => {
        const value = String(formData.get(name) ?? "").trim();
        if (required && !value) fieldErrors[name] = "Required.";
        else if (value.length > max) fieldErrors[name] = `Keep it under ${max} characters.`;
        return value;
    };
    const href = (name: string): string => {
        const value = text(name, 300);
        if (value && !SAFE_HREF.test(value)) fieldErrors[name] = "Use a path like /calculators, an anchor like /#contact, or a full https:// link.";
        return value;
    };
    return { text, href, fieldErrors };
}

export async function saveHeroAction(_prev: FormState, formData: FormData): Promise<FormState> {
    await requireAdmin();

    const { text, href, fieldErrors } = readFields(formData);
    const hero: HeroContent = {
        eyebrow: text("eyebrow", 120),
        headlineLead: text("headlineLead", 80),
        headlineHighlight: text("headlineHighlight", 40, false),
        subtext: text("subtext", 400),
        primaryCta: { label: text("primaryCta.label", 40), href: href("primaryCta.href") },
        secondaryCta: { label: text("secondaryCta.label", 40), href: href("secondaryCta.href") },
        sipCard: {
            label: text("sipCard.label", 40),
            amount: text("sipCard.amount", 30),
            caption: text("sipCard.caption", 60),
        },
        portfolioCard: {
            label: text("portfolioCard.label", 40),
            change: text("portfolioCard.change", 20, false),
            value: text("portfolioCard.value", 30),
            caption: text("portfolioCard.caption", 60),
        },
        strip: {
            title: text("strip.title", 100),
            text: text("strip.text", 300),
            disclaimer: text("strip.disclaimer", 300, false),
        },
    };

    if (Object.keys(fieldErrors).length > 0) {
        return { status: "error", message: "Some fields need fixing before saving.", fieldErrors };
    }

    try {
        await saveHero(hero);
    }
    catch (error) {
        console.error("[admin] saving hero failed:", error);
        return { status: "error", message: saveFailedMessage() };
    }

    revalidatePath("/");
    revalidatePath("/admin/content");
    return { status: "success", message: "Saved. The homepage now shows the new text." };
}
