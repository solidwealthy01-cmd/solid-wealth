import { OG_CONTENT_TYPE, OG_SIZE, renderOgImage } from "@/lib/og-image";
import { getPublishedPost, getPublishedPosts } from "@/lib/cms/blog";

export const alt = "Solid Wealth article";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export async function generateStaticParams() {
    return (await getPublishedPosts()).map((article) => ({ id: article.id }));
}

export const revalidate = 60;

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const article = await getPublishedPost(id);
    // The page itself 404s for an unknown or draft post; the card stays generic.
    if (!article) return renderOgImage({ eyebrow: "Blog", title: "Solid Wealth", subtitle: "Investment insights" });
    return renderOgImage({
        eyebrow: article.category,
        title: article.title,
        subtitle: `${article.readTime} · ${article.author.name}`,
    });
}
