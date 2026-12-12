import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteNewsAction } from "@/app/admin/news-actions";
import { DeleteButton } from "@/components/admin/delete-button";
import { NewsEditor } from "@/components/admin/news-editor";
import { getNews } from "@/lib/cms/news";
import { postToDraft } from "@/lib/cms/news-types";

export default async function EditNewsPage({ params, searchParams }: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ saved?: string }>;
}) {
    const { id } = await params;
    const { saved } = await searchParams;
    const item = await getNews(id);
    if (!item) notFound();

    return (
        <div className="max-w-5xl">
            <Link href="/admin/news" className="text-sm text-[#7A5A4A] hover:underline">← All news</Link>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-extrabold">Edit news item</h1>
                <DeleteButton id={item.id} title={item.title} action={deleteNewsAction} className="text-sm font-semibold" />
            </div>
            <NewsEditor key={item.id} draft={postToDraft(item)} publishedAt={item.publishedAt || undefined} justSaved={saved === "1"} />
        </div>
    );
}
