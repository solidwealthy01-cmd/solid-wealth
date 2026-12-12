import Link from "next/link";
import { NewsEditor } from "@/components/admin/news-editor";
import { emptyNewsDraft } from "@/lib/cms/news-types";

export default function NewNewsPage() {
    return (
        <div className="max-w-5xl">
            <Link href="/admin/news" className="text-sm text-[#7A5A4A] hover:underline">← All news</Link>
            <h1 className="mt-2 text-2xl font-extrabold">New news item</h1>
            <NewsEditor draft={emptyNewsDraft()} />
        </div>
    );
}
