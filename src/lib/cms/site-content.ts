// Editable copy for the public site. Defaults are the text the site shipped
// with, so every section looks identical until something is saved for it in
// the admin panel.

import { DEFAULT_HERO, type HeroContent } from "@/lib/cms/hero";
import {
    DEFAULT_CONTACT,
    DEFAULT_FEATURES,
    DEFAULT_NAVIGATION,
    DEFAULT_REVIEWS,
    type ContactContent,
    type FeaturesContent,
    type NavigationContent,
    type ReviewsContent,
} from "@/lib/cms/sections";
import { readStore, withStoreLock, writeStore } from "@/lib/cms/store";

export { DEFAULT_HERO, type HeroContent };

export interface SectionMap {
    hero: HeroContent;
    features: FeaturesContent;
    reviews: ReviewsContent;
    contact: ContactContent;
    navigation: NavigationContent;
}

export type SectionKey = keyof SectionMap;

const DEFAULTS: SectionMap = {
    hero: DEFAULT_HERO,
    features: DEFAULT_FEATURES,
    reviews: DEFAULT_REVIEWS,
    contact: DEFAULT_CONTACT,
    navigation: DEFAULT_NAVIGATION,
};

export interface SiteContent extends SectionMap {
    // When anything was last saved, and when each section was.
    updatedAt: string | null;
    sectionUpdatedAt: Partial<Record<SectionKey, string>>;
}

type StoredContent = Partial<SectionMap> & {
    updatedAt?: string;
    sectionUpdatedAt?: Partial<Record<SectionKey, string>>;
};

const STORE = "site-content";

// Fills anything missing or mistyped in a saved section from its default, so a
// file saved before a field existed still renders that field instead of
// leaving a hole in the page. Saved lists replace the default list whole.
function withDefaults<T>(fallback: T, saved: unknown): T {
    if (Array.isArray(fallback)) return (Array.isArray(saved) ? saved : fallback) as T;
    if (fallback && typeof fallback === "object") {
        const source = saved && typeof saved === "object" && !Array.isArray(saved) ? (saved as Record<string, unknown>) : {};
        const out: Record<string, unknown> = {};
        for (const [key, value] of Object.entries(fallback)) out[key] = withDefaults(value, source[key]);
        return out as T;
    }
    return (typeof saved === typeof fallback ? saved : fallback) as T;
}

export async function getSiteContent(): Promise<SiteContent> {
    const saved = (await readStore<StoredContent>(STORE)) ?? {};
    return {
        hero: withDefaults(DEFAULTS.hero, saved.hero),
        features: withDefaults(DEFAULTS.features, saved.features),
        reviews: withDefaults(DEFAULTS.reviews, saved.reviews),
        contact: withDefaults(DEFAULTS.contact, saved.contact),
        navigation: withDefaults(DEFAULTS.navigation, saved.navigation),
        updatedAt: saved.updatedAt ?? null,
        sectionUpdatedAt: saved.sectionUpdatedAt ?? {},
    };
}

export function saveSection<K extends SectionKey>(key: K, value: SectionMap[K]): Promise<void> {
    return withStoreLock(STORE, async () => {
        const current = (await readStore<StoredContent>(STORE)) ?? {};
        const now = new Date().toISOString();
        await writeStore<StoredContent>(STORE, {
            ...current,
            [key]: value,
            updatedAt: now,
            sectionUpdatedAt: { ...current.sectionUpdatedAt, [key]: now },
        });
    });
}

export function saveHero(hero: HeroContent): Promise<void> {
    return saveSection("hero", hero);
}
