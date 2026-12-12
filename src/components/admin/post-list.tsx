"use client";

import Link from "next/link";
import { useState } from "react";
import { deletePostAction } from "@/app/admin/blog-actions";
import { DeleteButton } from "@/components/admin/delete-button";
import { cn } from "@/lib/utils";

export interface PostRow {
    id: string;
    title: string;
    category: string;
    date: string;
    status: "published" | "draft";
}

export function PostList({ rows }: { rows: PostRow[] }) {
    const [query, setQuery] = useState("");
    const q = query.trim().toLowerCase();
    const visible = q ? rows.filter((r) => r.title.toLowerCase().includes(q) || r.category.toLowerCase().includes(q) || r.id.includes(q)) : rows;

    return (
        <div className="mt-6">
            <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search posts…"
                className="w-full max-w-sm rounded-lg border border-[#D9CBB6] bg-white px-3 py-2 text-sm outline-none focus:border-[#EE6A1A] focus:ring-2 focus:ring-[#EE6A1A]/20"
            />
            <div className="mt-4 overflow-hidden rounded-2xl border border-[#EADFCF] bg-white">
                {visible.length === 0 ? (
                    <p className="p-6 text-sm text-[#7A5A4A]">{rows.length === 0 ? "No posts yet." : "No posts match that search."}</p>
                ) : (
                    <ul className="divide-y divide-[#F1E7DA]">
                        {visible.map((row) => (
                            <li key={row.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
                                <div className="min-w-0 flex-1">
                                    <Link href={`/admin/blog/${row.id}`} className="font-bold hover:text-[#EE6A1A]">
                                        {row.title}
                                    </Link>
                                    <p className="mt-0.5 text-xs text-[#7A5A4A]">
                                        {row.category} · {row.date} · /blog/{row.id}
                                    </p>
                                </div>
                                <span
                                    className={cn(
                                        "rounded-full px-2.5 py-0.5 text-xs font-bold",
                                        row.status === "published" ? "bg-green-50 text-green-800" : "bg-[#F1E7DA] text-[#7A5A4A]",
                                    )}
                                >
                                    {row.status === "published" ? "Published" : "Draft"}
                                </span>
                                <div className="flex items-center gap-3 text-sm">
                                    <Link href={`/admin/blog/${row.id}`} className="font-semibold text-[#B4560A] hover:underline">Edit</Link>
                                    {row.status === "published" && (
                                        <Link href={`/blog/${row.id}`} target="_blank" className="text-[#5A3A2C] hover:underline">View ↗</Link>
                                    )}
                                    <DeleteButton id={row.id} title={row.title} action={deletePostAction} />
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}
