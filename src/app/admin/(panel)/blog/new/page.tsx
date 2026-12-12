import Link from "next/link";
import { PostEditor } from "@/components/admin/post-editor";
import { getAllPosts } from "@/lib/cms/blog";
import { emptyPostInput } from "@/lib/cms/post-input";

export default async function NewPostPage() {
    const otherPosts = (await getAllPosts()).map((p) => ({ id: p.id, title: p.title }));
    return (
        <div className="max-w-4xl">
            <Link href="/admin/blog" className="text-sm text-[#7A5A4A] hover:underline">← All posts</Link>
            <h1 className="mt-2 text-2xl font-extrabold">New post</h1>
            <PostEditor post={emptyPostInput()} otherPosts={otherPosts} />
        </div>
    );
}
