// Blog posts edited in the admin panel.
//
// Until the first save, the posts are the ones written into lib/blog-data.ts.
// The first save copies them all into the store, and from then on the store is
// the main list: a seeded post deleted in the panel stays deleted.
//
// Posts added to lib/blog-data.ts after that first save still appear: the store
// remembers which seeded posts it has already taken in (seedIds), and any seeded
// post it has not seen yet is shown on top of the stored list.

import { BLOG_ARTICLES, type BlogArticle } from "@/lib/blog-data";
import { readStore, withStoreLock, writeStore } from "@/lib/cms/store";

const STORE = "blog-posts";

interface BlogStore {
    posts: BlogArticle[];
    /** Ids of the seeded posts the store has taken in. Missing in stores saved before this existed. */
    seedIds?: string[];
}

// The posts that were seeded before seedIds was recorded. A store without
// seedIds has already seen these, whether it still holds them or not.
const ORIGINAL_SEED_IDS = [
    "how-corporate-bonds-work",
    "top-equity-mutual-funds-2026",
    "sip-vs-lumpsum-wealth-guide",
    "nifty-50-rallies-fii-inflows",
    "nri-taxation-fema-rules-guide",
    "gold-mcx-historic-rally-hedge",
    "nityas-gems-jewellery-ipo-details",
    "elevate-campuses-ipo-day-3",
    "swastika-infra-ipo-day-3",
    "armee-infotech-ipo-day-3",
];

function seeded(): BlogArticle[] {
    return BLOG_ARTICLES.map((post) => ({ ...post, status: "published" as const }));
}

async function loadAll(): Promise<BlogArticle[]> {
    const saved = await readStore<BlogStore>(STORE);
    if (!saved || !Array.isArray(saved.posts)) return seeded();
    const seen = new Set([...(saved.seedIds ?? ORIGINAL_SEED_IDS), ...saved.posts.map((p) => p.id)]);
    const fresh = seeded().filter((post) => !seen.has(post.id));
    return [...fresh, ...saved.posts];
}

async function write(posts: BlogArticle[]): Promise<void> {
    await writeStore<BlogStore>(STORE, { posts, seedIds: BLOG_ARTICLES.map((p) => p.id) });
}

function isPublished(post: BlogArticle): boolean {
    return post.status !== "draft";
}

// Admin views: every post, drafts included, in the order the site lists them.
export async function getAllPosts(): Promise<BlogArticle[]> {
    return loadAll();
}

export async function getPost(id: string): Promise<BlogArticle | null> {
    return (await loadAll()).find((post) => post.id === id) ?? null;
}

// Public views: drafts are never shown.
export async function getPublishedPosts(): Promise<BlogArticle[]> {
    return (await loadAll()).filter(isPublished);
}

export async function getPublishedPost(id: string): Promise<BlogArticle | null> {
    const post = await getPost(id);
    return post && isPublished(post) ? post : null;
}

export class PostIdTakenError extends Error {}

// Creates the post when originalId is null, otherwise replaces the post that
// had originalId (its id may have changed). New posts go to the top of the list.
export function upsertPost(post: BlogArticle, originalId: string | null): Promise<void> {
    return withStoreLock(STORE, async () => {
        const posts = await loadAll();
        const clash = posts.find((existing) => existing.id === post.id && existing.id !== originalId);
        if (clash) throw new PostIdTakenError(`A post with the address "${post.id}" already exists.`);

        let next: BlogArticle[];
        const index = originalId === null ? -1 : posts.findIndex((existing) => existing.id === originalId);
        if (index === -1) {
            next = [post, ...posts];
        }
        else {
            next = [...posts];
            next[index] = post;
        }

        // Keep "related posts" links pointing at the post after an address change.
        if (originalId && originalId !== post.id) {
            next = next.map((other) => ({
                ...other,
                relatedPostIds: other.relatedPostIds.map((related) => (related === originalId ? post.id : related)),
            }));
        }
        await write(next);
    });
}

export function deletePost(id: string): Promise<void> {
    return withStoreLock(STORE, async () => {
        const posts = await loadAll();
        const next = posts
            .filter((post) => post.id !== id)
            .map((post) => ({ ...post, relatedPostIds: post.relatedPostIds.filter((related) => related !== id) }));
        await write(next);
    });
}
