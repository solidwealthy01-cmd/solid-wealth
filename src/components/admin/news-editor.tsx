"use client";

import { type FormEvent, startTransition, useActionState, useState } from "react";
import type { FormState } from "@/app/admin/actions";
import { saveNewsAction } from "@/app/admin/news-actions";
import { Field, Panel, inputClass } from "@/components/admin/form-kit";
import { ImageField } from "@/components/admin/image-field";
import { NewsCard } from "@/components/news/news-card";
import { type NewsDraft, toNewsArticle } from "@/lib/cms/news-types";
import { slugify, splitLines, splitParagraphs } from "@/lib/cms/post-input";
import { NEWS_CATEGORIES, type NewsCategory } from "@/lib/news";

const initial: FormState = { status: "idle" };

export function NewsEditor({ draft: initialDraft, publishedAt, justSaved }: { draft: NewsDraft; publishedAt?: string; justSaved?: boolean }) {
    const [draft, setDraft] = useState<NewsDraft>(initialDraft);
    const isNew = !initialDraft.id;
    // While creating, the address follows the headline until edited by hand.
    const [slugTouched, setSlugTouched] = useState(!isNew);
    const [state, action, pending] = useActionState(saveNewsAction, initial);
    const errors = state.fieldErrors ?? {};
    const update = (patch: Partial<NewsDraft>) => setDraft((prev) => ({ ...prev, ...patch }));

    // Submitted by hand so a failed save keeps the edits (see HeroForm).
    const onSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const formData = new FormData();
        formData.set("news", JSON.stringify(draft));
        startTransition(() => action(formData));
    };

    const preview = toNewsArticle({
        ...draft,
        id: draft.id || "000000000000",
        title: draft.title || "Headline",
        summary: draft.summary || "Summary",
        body: splitParagraphs(draft.body),
        keyPoints: splitLines(draft.keyPoints),
        image: /^(https:\/\/|\/(?!\/))/.test(draft.image) ? draft.image : "",
        publishedAt: publishedAt || new Date().toISOString(),
    });
    const message = state.status !== "idle" ? state : justSaved ? { status: "success" as const, message: "Saved." } : null;

    return (
        <form onSubmit={onSubmit} className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="space-y-6">
                <Panel title="Story">
                    <Field label="Headline" error={errors.title}>
                        <input
                            value={draft.title}
                            onChange={(e) => update({ title: e.target.value, ...(slugTouched ? {} : { slug: slugify(e.target.value) }) })}
                            className={inputClass}
                        />
                    </Field>
                    <Field
                        label="Web address"
                        error={errors.slug}
                        hint={isNew ? <>The story will live at /news/{draft.slug || "…"}</> : <>Changing this breaks links people have already shared to /news/{initialDraft.slug}.</>}
                    >
                        <input value={draft.slug} onChange={(e) => { setSlugTouched(true); update({ slug: e.target.value.toLowerCase() }); }} className={inputClass + " font-mono"} />
                    </Field>
                    <Field label="Summary" error={errors.summary} hint="Shown on the card and at the top of the story.">
                        <textarea rows={3} value={draft.summary} onChange={(e) => update({ summary: e.target.value })} className={inputClass} />
                    </Field>
                    <Field label="Full story" optional error={errors.body} hint="Leave a blank line between paragraphs.">
                        <textarea rows={8} value={draft.body} onChange={(e) => update({ body: e.target.value })} className={inputClass} />
                    </Field>
                    <Field label="Key points" optional error={errors.keyPoints} hint="One per line, up to 10.">
                        <textarea rows={4} value={draft.keyPoints} onChange={(e) => update({ keyPoints: e.target.value })} className={inputClass} />
                    </Field>
                    <Field label="What it means for investors" optional error={errors.investorImpact}>
                        <textarea rows={3} value={draft.investorImpact} onChange={(e) => update({ investorImpact: e.target.value })} className={inputClass} />
                    </Field>
                </Panel>

                <Panel title="Details">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Category" error={errors.category} hint="Decides which category filter shows it.">
                            <select value={draft.category} onChange={(e) => update({ category: e.target.value as NewsCategory })} className={inputClass}>
                                {NEWS_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                            </select>
                        </Field>
                        <Field label="Source" optional error={errors.source} hint="Credited on the card as “Source: …”.">
                            <input value={draft.source} onChange={(e) => update({ source: e.target.value })} placeholder="Solid Wealth" className={inputClass} />
                        </Field>
                    </div>
                    <ImageField label="Image" optional value={draft.image} onChange={(image) => update({ image })} error={errors.image} />
                    <Field label="Image credit" optional error={errors.imageCredit} hint="Shown under the picture on the story page.">
                        <input value={draft.imageCredit} onChange={(e) => update({ imageCredit: e.target.value })} className={inputClass} />
                    </Field>
                    <label className="flex items-center gap-2 text-sm font-semibold">
                        <input type="checkbox" className="accent-[#EE6A1A]" checked={draft.pinned} onChange={(e) => update({ pinned: e.target.checked })} />
                        Pin to the top of the news feeds
                    </label>
                </Panel>
            </div>

            <aside className="space-y-3 lg:sticky lg:top-6 lg:self-start">
                <p className="text-xs font-bold uppercase tracking-wider text-[#B4560A]">Card preview</p>
                {/* The real news card, so the preview matches the site. */}
                <div className="pointer-events-none">
                    <NewsCard article={preview} />
                </div>
                <select
                    aria-label="Status"
                    value={draft.status}
                    onChange={(e) => update({ status: e.target.value as NewsDraft["status"] })}
                    className="w-full rounded-lg border border-[#D9CBB6] bg-white px-3 py-2.5 text-sm font-semibold"
                >
                    <option value="published">Published</option>
                    <option value="draft">Draft (hidden)</option>
                </select>
                <button type="submit" disabled={pending} className="w-full rounded-lg bg-[#EE6A1A] px-5 py-2.5 font-bold text-white transition hover:bg-[#D45A10] disabled:opacity-60">
                    {pending ? "Saving…" : isNew ? "Create news item" : "Save changes"}
                </button>
                {!isNew && initialDraft.status === "published" && (
                    <a href={`/news/${initialDraft.slug}`} target="_blank" className="block text-center text-sm text-[#5A3A2C] hover:underline">View on site ↗</a>
                )}
                {message && (
                    <p role="status" className={message.status === "success" ? "text-sm text-green-700" : "text-sm text-red-700"}>{message.message}</p>
                )}
            </aside>
        </form>
    );
}
