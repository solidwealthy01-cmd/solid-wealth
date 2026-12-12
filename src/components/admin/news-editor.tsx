"use client";

import { type FormEvent, type ReactNode, startTransition, useActionState, useState } from "react";
import type { FormState } from "@/app/admin/actions";
import { saveNewsAction } from "@/app/admin/news-actions";
import { ImageField } from "@/components/admin/image-field";
import { NEWS_CATEGORIES, NEWS_SENTIMENTS, type NewsPost, defaultSentimentLabel, defaultTag } from "@/lib/cms/news-types";
import { cn } from "@/lib/utils";

const input =
    "mt-1 w-full rounded-lg border border-[#D9CBB6] bg-white px-3 py-2 text-sm outline-none focus:border-[#EE6A1A] focus:ring-2 focus:ring-[#EE6A1A]/20";

function Field({ label, hint, error, optional, className, children }: {
    label: string; hint?: ReactNode; error?: string; optional?: boolean; className?: string; children: ReactNode;
}) {
    return (
        <label className={cn("block", className)}>
            <span className="text-sm font-semibold">
                {label}
                {optional && <span className="font-normal text-[#A89584]"> (optional)</span>}
            </span>
            {children}
            {error ? <span className="mt-1 block text-xs text-red-700">{error}</span>
                : hint ? <span className="mt-1 block text-xs text-[#7A5A4A]">{hint}</span> : null}
        </label>
    );
}

const initial: FormState = { status: "idle" };

export function NewsEditor({ item: initialItem, justSaved }: { item: NewsPost; justSaved?: boolean }) {
    const [item, setItem] = useState<NewsPost>(initialItem);
    const [state, action, pending] = useActionState(saveNewsAction, initial);
    const errors = state.fieldErrors ?? {};
    const isNew = !initialItem.id;
    const update = (patch: Partial<NewsPost>) => setItem((prev) => ({ ...prev, ...patch }));

    // Submitted by hand so a failed save keeps the edits (see HeroForm).
    const onSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const formData = new FormData();
        formData.set("news", JSON.stringify(item));
        startTransition(() => action(formData));
    };

    const tag = item.tag || defaultTag(item.category);
    const sentimentLabel = item.sentimentLabel || defaultSentimentLabel(item.sentiment);
    const message = state.status !== "idle" ? state : justSaved ? { status: "success" as const, message: "Saved." } : null;

    return (
        <form onSubmit={onSubmit} className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="space-y-6">
                <section className="space-y-4 rounded-2xl border border-[#EADFCF] bg-white p-5">
                    <Field label="Headline" error={errors.title}>
                        <input value={item.title} onChange={(e) => update({ title: e.target.value })} className={input} />
                    </Field>
                    <Field label="Summary" error={errors.summary} hint="Two lines show on the card.">
                        <textarea rows={3} value={item.summary} onChange={(e) => update({ summary: e.target.value })} className={input} />
                    </Field>
                    <Field label="Link for “Read full story”" optional error={errors.url} hint="A post on this site (/blog/my-post) or the original source. Leave blank to hide the link.">
                        <input value={item.url} onChange={(e) => update({ url: e.target.value })} placeholder="/blog/… or https://…" className={input} />
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Source" optional error={errors.source}>
                            <input value={item.source} onChange={(e) => update({ source: e.target.value })} placeholder="Solid Wealth" className={input} />
                        </Field>
                        <Field label="Date" error={errors.publishedAt}>
                            <input type="date" value={item.publishedAt} onChange={(e) => update({ publishedAt: e.target.value })} className={input} />
                        </Field>
                    </div>
                    <ImageField label="Image" optional value={item.image} onChange={(image) => update({ image })} error={errors.image} />
                </section>

                <section className="space-y-4 rounded-2xl border border-[#EADFCF] bg-white p-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Topic" error={errors.category} hint="Decides which topic button on /blog shows it.">
                            <select value={item.category} onChange={(e) => update({ category: e.target.value as NewsPost["category"] })} className={input}>
                                {NEWS_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                            </select>
                        </Field>
                        <Field label="Label on the card" optional error={errors.tag}>
                            <input value={item.tag} onChange={(e) => update({ tag: e.target.value })} placeholder={defaultTag(item.category)} className={input} />
                        </Field>
                        <Field label="Sentiment" error={errors.sentiment}>
                            <select value={item.sentiment} onChange={(e) => update({ sentiment: e.target.value as NewsPost["sentiment"] })} className={input}>
                                {NEWS_SENTIMENTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                            </select>
                        </Field>
                        <Field label="Sentiment text" optional error={errors.sentimentLabel} hint="e.g. Strong Inflow Trend">
                            <input value={item.sentimentLabel} onChange={(e) => update({ sentimentLabel: e.target.value })} placeholder={defaultSentimentLabel(item.sentiment)} className={input} />
                        </Field>
                    </div>
                    <label className="flex items-center gap-2 text-sm font-semibold">
                        <input type="checkbox" className="accent-[#EE6A1A]" checked={item.pinned} onChange={(e) => update({ pinned: e.target.checked })} />
                        Pin to the top of the feed
                    </label>
                </section>
            </div>

            <aside className="space-y-3 lg:sticky lg:top-6 lg:self-start">
                <p className="text-xs font-bold uppercase tracking-wider text-[#B4560A]">Card preview</p>
                {/* Mirrors the card in the blog page's news feed. */}
                <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-4 text-[#1a2332] shadow-2xs">
                    {item.image && /^(https:\/\/|\/(?!\/))/.test(item.image) && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.image} alt="" className="aspect-[16/9] w-full rounded-lg object-cover" />
                    )}
                    <div className="flex items-center justify-between text-[10px]">
                        <span className="rounded-full border border-orange-200/60 bg-orange-50 px-2.5 py-0.5 font-extrabold uppercase text-[#e65100]">{tag}</span>
                        <span className="text-gray-400">{item.source || "Solid Wealth"}</span>
                    </div>
                    <p className="line-clamp-2 text-sm font-bold leading-snug">{item.title || "Headline"}</p>
                    <p className="line-clamp-2 text-xs leading-relaxed text-gray-500">{item.summary || "Summary"}</p>
                    <div className="flex items-center justify-between border-t border-gray-100 pt-2 text-[11px]">
                        <span className={cn("font-bold", item.sentiment === "bullish" ? "text-emerald-600" : item.sentiment === "bearish" ? "text-rose-600" : "text-blue-600")}>
                            ● {sentimentLabel}
                        </span>
                        {item.url && <span className="font-semibold text-gray-500">Read Full Story ↗</span>}
                    </div>
                </div>

                <select
                    aria-label="Status"
                    value={item.status}
                    onChange={(e) => update({ status: e.target.value as NewsPost["status"] })}
                    className="w-full rounded-lg border border-[#D9CBB6] bg-white px-3 py-2.5 text-sm font-semibold"
                >
                    <option value="published">Published</option>
                    <option value="draft">Draft (hidden)</option>
                </select>
                <button type="submit" disabled={pending} className="w-full rounded-lg bg-[#EE6A1A] px-5 py-2.5 font-bold text-white transition hover:bg-[#D45A10] disabled:opacity-60">
                    {pending ? "Saving…" : isNew ? "Create news item" : "Save changes"}
                </button>
                {message && (
                    <p role="status" className={message.status === "success" ? "text-sm text-green-700" : "text-sm text-red-700"}>{message.message}</p>
                )}
            </aside>
        </form>
    );
}
