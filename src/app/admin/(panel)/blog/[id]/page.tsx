import Link from "next/link";
import { notFound } from "next/navigation";
import { PostEditor } from "@/components/admin/post-editor";
import { deletePostAction } from "@/app/admin/blog-actions";
import { DeleteButton } from "@/components/admin/delete-button";
import { getAllPosts } from "@/lib/cms/blog";
import { articleToInput } from "@/lib/cms/post-input";

export default async function EditPostPage({ params, searchParams }: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ saved?: string }>;
}) {
    const { id } = await params;
    const { saved } = await searchParams;
    const posts = await getAllPosts();
    const post = posts.find((p) => p.id === id);
    if (!post) notFound();

    return (
        <div className="max-w-4xl">
            <Link href="/admin/blog" className="text-sm text-[#7A5A4A] hover:underline">← All posts</Link>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-extrabold">Edit post</h1>
                <DeleteButton id={post.id} title={post.title} action={deletePostAction} className="text-sm font-semibold" />
            </div>
            {/* Keyed by id so switching posts (or renaming one) starts a fresh editor. */}
            <PostEditor
                key={post.id}
                post={articleToInput(post)}
                otherPosts={posts.filter((p) => p.id !== post.id).map((p) => ({ id: p.id, title: p.title }))}
                justSaved={saved === "1"}
                hasComparisonTable={Boolean(post.comparisonTable)}
            />
        </div>
    );
}
