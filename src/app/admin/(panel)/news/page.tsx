import Link from "next/link";
import { deleteNewsAction } from "@/app/admin/news-actions";
import { DeleteButton } from "@/components/admin/delete-button";
import { getAllNews } from "@/lib/cms/news";
import { categoryLabel } from "@/lib/cms/news-types";
import { formatNewsDateTime } from "@/lib/news";
import { cn } from "@/lib/utils";

export default async function AdminNewsPage() {
    const items = await getAllNews();

    return (
        <div className="max-w-5xl">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-extrabold">News</h1>
                    <p className="mt-1 max-w-2xl text-sm text-[#7A5A4A]">
                        Your news is mixed into the backend&apos;s news on <Link href="/news" target="_blank" className="underline">/news</Link> and
                        in the news feed on <Link href="/blog" target="_blank" className="underline">/blog</Link>, by date. Pinned items stay at the top.
                        Each item has its own page at /news/&lt;address&gt;.
                    </p>
                </div>
                <Link href="/admin/news/new" className="rounded-lg bg-[#EE6A1A] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#D45A10]">
                    + New news item
                </Link>
            </div>

            <div className="mt-6 overflow-hidden rounded-2xl border border-[#EADFCF] bg-white">
                {items.length === 0 ? (
                    <p className="p-6 text-sm text-[#7A5A4A]">No news items yet. The feeds show the backend&apos;s stories only.</p>
                ) : (
                    <ul className="divide-y divide-[#F1E7DA]">
                        {items.map((item) => (
                            <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
                                <div className="min-w-0 flex-1">
                                    <Link href={`/admin/news/${item.id}`} className="font-bold hover:text-[#EE6A1A]">
                                        {item.pinned && <span title="Pinned">📌 </span>}
                                        {item.title}
                                    </Link>
                                    <p className="mt-0.5 text-xs text-[#7A5A4A]">
                                        {categoryLabel(item.category)} · {item.publishedAt ? formatNewsDateTime(item.publishedAt) : "Not published yet"} · /news/{item.slug}
                                    </p>
                                </div>
                                <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-bold", item.status === "published" ? "bg-green-50 text-green-800" : "bg-[#F1E7DA] text-[#7A5A4A]")}>
                                    {item.status === "published" ? "Published" : "Draft"}
                                </span>
                                <div className="flex items-center gap-3 text-sm">
                                    <Link href={`/admin/news/${item.id}`} className="font-semibold text-[#B4560A] hover:underline">Edit</Link>
                                    {item.status === "published" && (
                                        <Link href={`/news/${item.slug}`} target="_blank" className="text-[#5A3A2C] hover:underline">View ↗</Link>
                                    )}
                                    <DeleteButton id={item.id} title={item.title} action={deleteNewsAction} />
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}
