import Link from "next/link";
import { PostList } from "@/components/admin/post-list";
import { getAllPosts } from "@/lib/cms/blog";

export default async function AdminBlogPage() {
    const posts = await getAllPosts();
    const rows = posts.map((post) => ({
        id: post.id,
        title: post.title,
        category: post.category,
        date: post.date,
        status: post.status ?? "published",
    }));

    return (
        <div className="max-w-5xl">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-extrabold">Blog posts</h1>
                    <p className="mt-1 text-sm text-[#7A5A4A]">
                        {rows.filter((r) => r.status === "published").length} published · {rows.filter((r) => r.status === "draft").length} drafts.
                        Posts appear on <Link href="/blog" target="_blank" className="underline">/blog</Link> in this order.
                    </p>
                </div>
                <Link href="/admin/blog/new" className="rounded-lg bg-[#EE6A1A] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#D45A10]">
                    + New post
                </Link>
            </div>
            <PostList rows={rows} />
        </div>
    );
}
