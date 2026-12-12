import Link from "next/link";
import { getAllPosts } from "@/lib/cms/blog";
import { getAllNews } from "@/lib/cms/news";
import { type SiteContent, getSiteContent } from "@/lib/cms/site-content";

const SECTIONS: { key: "features" | "reviews" | "contact" | "navigation"; title: string; href: string; describe: (c: SiteContent) => string }[] = [
    { key: "features", title: "Homepage features", href: "/admin/content/features", describe: (c) => `${c.features.slides.length} slides` },
    { key: "reviews", title: "Homepage reviews", href: "/admin/content/reviews", describe: (c) => c.reviews.reviews.map((r) => r.author).join(", ") },
    { key: "contact", title: "Homepage contact", href: "/admin/content/contact", describe: (c) => c.contact.heading.replace(/\*/g, "").replace(/\n/g, " ") },
    { key: "navigation", title: "Navigation & footer", href: "/admin/content/navigation", describe: (c) => `${c.navigation.navLinks.length} menu links · ${c.navigation.footerLinks.length} footer links` },
];

function formatUpdated(iso: string | null): string {
    if (!iso) return "Never edited — showing the built-in text";
    return `Last saved ${new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })} IST`;
}

export default async function AdminDashboardPage() {
    const [content, posts, news] = await Promise.all([getSiteContent(), getAllPosts(), getAllNews()]);
    const { hero, sectionUpdatedAt } = content;
    const drafts = posts.filter((p) => p.status === "draft").length;

    return (
        <div className="max-w-4xl">
            <h1 className="text-2xl font-extrabold">Dashboard</h1>
            <p className="mt-1 text-sm text-[#7A5A4A]">Edit the website&apos;s content. Changes go live as soon as you save.</p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
                <Link href="/admin/content" className="rounded-2xl border border-[#EADFCF] bg-white p-5 transition hover:border-[#EE6A1A]">
                    <p className="text-sm font-bold text-[#B4560A]">Homepage hero</p>
                    <p className="mt-2 text-lg font-extrabold">{hero.headlineLead} {hero.headlineHighlight}</p>
                    <p className="mt-2 text-xs text-[#7A5A4A]">{formatUpdated(sectionUpdatedAt.hero ?? null)}</p>
                </Link>
                {SECTIONS.map((section) => (
                    <Link key={section.key} href={section.href} className="rounded-2xl border border-[#EADFCF] bg-white p-5 transition hover:border-[#EE6A1A]">
                        <p className="text-sm font-bold text-[#B4560A]">{section.title}</p>
                        <p className="mt-2 text-sm text-[#5A3A2C]">{section.describe(content)}</p>
                        <p className="mt-2 text-xs text-[#7A5A4A]">{formatUpdated(sectionUpdatedAt[section.key] ?? null)}</p>
                    </Link>
                ))}
                <Link href="/admin/blog" className="rounded-2xl border border-[#EADFCF] bg-white p-5 transition hover:border-[#EE6A1A]">
                    <p className="text-sm font-bold text-[#B4560A]">Blog posts</p>
                    <p className="mt-2 text-lg font-extrabold">{posts.length - drafts} published</p>
                    <p className="mt-2 text-xs text-[#7A5A4A]">{drafts} {drafts === 1 ? "draft" : "drafts"} · Latest: {posts[0]?.title ?? "none"}</p>
                </Link>
                <Link href="/admin/news" className="rounded-2xl border border-[#EADFCF] bg-white p-5 transition hover:border-[#EE6A1A]">
                    <p className="text-sm font-bold text-[#B4560A]">News</p>
                    <p className="mt-2 text-lg font-extrabold">{news.filter((n) => n.status === "published").length} live in the news feeds</p>
                    <p className="mt-2 text-xs text-[#7A5A4A]">{news.filter((n) => n.pinned).length} pinned · Latest: {news[0]?.title ?? "none yet"}</p>
                </Link>
            </div>
        </div>
    );
}
