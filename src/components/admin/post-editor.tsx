"use client";

import Link from "next/link";
import { type FormEvent, type ReactNode, startTransition, useActionState, useState } from "react";
import type { FormState } from "@/app/admin/actions";
import { savePostAction } from "@/app/admin/blog-actions";
import { ImageField } from "@/components/admin/image-field";
import { ALL_TOPIC_TAGS, BLOG_CATEGORIES } from "@/lib/blog-data";
import { type PostInput, type PostSectionInput, estimateReadTime, slugify } from "@/lib/cms/post-input";
import { cn } from "@/lib/utils";

const input =
    "mt-1 w-full rounded-lg border border-[#D9CBB6] bg-white px-3 py-2 text-sm outline-none focus:border-[#EE6A1A] focus:ring-2 focus:ring-[#EE6A1A]/20";
const smallButton = "rounded-md border border-[#D9CBB6] px-2 py-1 text-xs font-semibold text-[#5A3A2C] hover:bg-[#FAF6EF] disabled:opacity-40";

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

function Panel({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
    return (
        <section className="rounded-2xl border border-[#EADFCF] bg-white p-5">
            <h2 className="text-sm font-bold">{title}</h2>
            {description && <p className="mt-0.5 text-xs text-[#7A5A4A]">{description}</p>}
            <div className="mt-4 space-y-4">{children}</div>
        </section>
    );
}

function move<T>(list: T[], from: number, to: number): T[] {
    if (to < 0 || to >= list.length) return list;
    const next = [...list];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    return next;
}

const initial: FormState = { status: "idle" };

export function PostEditor({ post: initialPost, otherPosts, justSaved, hasComparisonTable }: {
    post: PostInput;
    otherPosts: { id: string; title: string }[];
    justSaved?: boolean;
    hasComparisonTable?: boolean;
}) {
    const [post, setPost] = useState<PostInput>(initialPost);
    // While creating, the address follows the title until it is edited by hand.
    const [idTouched, setIdTouched] = useState(initialPost.originalId !== null);
    const [state, action, pending] = useActionState(savePostAction, initial);
    const errors = state.fieldErrors ?? {};
    const isNew = initialPost.originalId === null;

    const update = (patch: Partial<PostInput>) => setPost((prev) => ({ ...prev, ...patch }));
    const updateSection = (index: number, patch: Partial<PostSectionInput>) =>
        setPost((prev) => ({ ...prev, content: prev.content.map((s, i) => (i === index ? { ...s, ...patch } : s)) }));
    const updateFaq = (index: number, patch: Partial<PostInput["faqs"][number]>) =>
        setPost((prev) => ({ ...prev, faqs: prev.faqs.map((f, i) => (i === index ? { ...f, ...patch } : f)) }));

    // Sent as one JSON field: the sections and FAQs are nested lists, which flat
    // form fields express badly. Submitted by hand so a failed save keeps edits.
    const onSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const formData = new FormData();
        formData.set("post", JSON.stringify(post));
        startTransition(() => action(formData));
    };

    const message = state.status !== "idle" ? state : justSaved ? { status: "success" as const, message: "Saved." } : null;

    return (
        <form onSubmit={onSubmit} className="mt-6 space-y-6">
            <Panel title="Basics">
                <Field label="Title" error={errors.title}>
                    <input
                        value={post.title}
                        onChange={(e) => update({ title: e.target.value, ...(idTouched ? {} : { id: slugify(e.target.value) }) })}
                        className={input}
                    />
                </Field>
                <Field
                    label="Web address"
                    error={errors.id}
                    hint={isNew ? <>The post will live at /blog/{post.id || "…"}</> : <>Changing this breaks links people have already shared to /blog/{initialPost.originalId}.</>}
                >
                    <input
                        value={post.id}
                        onChange={(e) => { setIdTouched(true); update({ id: e.target.value.toLowerCase() }); }}
                        className={cn(input, "font-mono")}
                    />
                </Field>
                <Field label="Summary" error={errors.summary} hint="Shown on the blog card and in search results.">
                    <textarea rows={3} value={post.summary} onChange={(e) => update({ summary: e.target.value })} className={input} />
                </Field>
                <div className="grid gap-4 sm:grid-cols-3">
                    <Field label="Category" error={errors.categorySlug}>
                        <select
                            value={post.categorySlug}
                            onChange={(e) => update({ categorySlug: e.target.value as PostInput["categorySlug"] })}
                            className={input}
                        >
                            {BLOG_CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}
                        </select>
                    </Field>
                    <Field label="Date" error={errors.publishedAt}>
                        <input type="date" value={post.publishedAt} onChange={(e) => update({ publishedAt: e.target.value })} className={input} />
                    </Field>
                    <Field label="Read time" optional hint={`Leave blank for "${estimateReadTime(post)}"`}>
                        <input value={post.readTime} onChange={(e) => update({ readTime: e.target.value })} placeholder={estimateReadTime(post)} className={input} />
                    </Field>
                </div>
                <Field label="Tags" optional error={errors.tags} hint="Comma-separated, e.g. SIP, Mutual Funds, Tax">
                    <input value={post.tags} onChange={(e) => update({ tags: e.target.value })} list="topic-tags" className={input} />
                    <datalist id="topic-tags">{ALL_TOPIC_TAGS.map((t) => <option key={t} value={t} />)}</datalist>
                </Field>
            </Panel>

            <Panel title="Images and author">
                <ImageField label="Cover image" value={post.image} onChange={(image) => update({ image })} error={errors.image} />
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Author name" error={errors["author.name"]}>
                        <input value={post.author.name} onChange={(e) => update({ author: { ...post.author, name: e.target.value } })} className={input} />
                    </Field>
                    <Field label="Author role" optional error={errors["author.role"]}>
                        <input value={post.author.role} onChange={(e) => update({ author: { ...post.author, role: e.target.value } })} className={input} />
                    </Field>
                </div>
                <ImageField
                    label="Author photo"
                    optional
                    value={post.author.avatar}
                    onChange={(avatar) => update({ author: { ...post.author, avatar } })}
                    error={errors["author.avatar"]}
                    previewClassName="size-16 rounded-full"
                />
            </Panel>

            <Panel title="Article" description="Each section has an optional heading, paragraphs (leave a blank line between paragraphs) and optional bullet points (one per line).">
                {errors.content && <p className="text-xs text-red-700">{errors.content}</p>}
                {post.content.map((section, i) => (
                    <div key={i} className="rounded-xl border border-[#F1E7DA] bg-[#FFFCF7] p-4">
                        <div className="mb-3 flex items-center justify-between gap-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-[#B4560A]">Section {i + 1}</span>
                            <div className="flex gap-1.5">
                                <button type="button" className={smallButton} disabled={i === 0} onClick={() => update({ content: move(post.content, i, i - 1) })}>↑</button>
                                <button type="button" className={smallButton} disabled={i === post.content.length - 1} onClick={() => update({ content: move(post.content, i, i + 1) })}>↓</button>
                                <button
                                    type="button"
                                    className={cn(smallButton, "text-red-700")}
                                    disabled={post.content.length === 1}
                                    onClick={() => update({ content: post.content.filter((_, j) => j !== i) })}
                                >
                                    Remove
                                </button>
                            </div>
                        </div>
                        <div className="space-y-3">
                            <Field label="Heading" optional error={errors[`content.${i}.heading`]}>
                                <input value={section.heading} onChange={(e) => updateSection(i, { heading: e.target.value })} className={input} />
                            </Field>
                            <Field label="Paragraphs" error={errors[`content.${i}.body`]}>
                                <textarea rows={6} value={section.body} onChange={(e) => updateSection(i, { body: e.target.value })} className={input} />
                            </Field>
                            <Field label="Bullet points" optional error={errors[`content.${i}.bullets`]}>
                                <textarea rows={3} value={section.bullets} onChange={(e) => updateSection(i, { bullets: e.target.value })} className={input} />
                            </Field>
                        </div>
                    </div>
                ))}
                <button type="button" className={smallButton} onClick={() => update({ content: [...post.content, { heading: "", body: "", bullets: "" }] })}>
                    + Add section
                </button>
                {hasComparisonTable && (
                    <p className="text-xs text-[#7A5A4A]">This post also has a comparison table. It isn&apos;t editable here yet and is kept as it is when you save.</p>
                )}
            </Panel>

            <Panel title="FAQs" description="Optional. Shown at the end of the post and given to Google as FAQ data.">
                {errors.faqs && <p className="text-xs text-red-700">{errors.faqs}</p>}
                {post.faqs.map((faq, i) => (
                    <div key={i} className="rounded-xl border border-[#F1E7DA] bg-[#FFFCF7] p-4">
                        <div className="space-y-3">
                            <Field label={`Question ${i + 1}`}>
                                <input value={faq.question} onChange={(e) => updateFaq(i, { question: e.target.value })} className={input} />
                            </Field>
                            <Field label="Answer" error={errors[`faqs.${i}`]}>
                                <textarea rows={3} value={faq.answer} onChange={(e) => updateFaq(i, { answer: e.target.value })} className={input} />
                            </Field>
                        </div>
                        <button type="button" className={cn(smallButton, "mt-3 text-red-700")} onClick={() => update({ faqs: post.faqs.filter((_, j) => j !== i) })}>
                            Remove question
                        </button>
                    </div>
                ))}
                <button type="button" className={smallButton} onClick={() => update({ faqs: [...post.faqs, { question: "", answer: "" }] })}>
                    + Add question
                </button>
            </Panel>

            {otherPosts.length > 0 && (
                <Panel title="Related posts" description="Up to 3 are shown under the article. Pick up to 6.">
                    <div className="grid max-h-64 gap-1.5 overflow-y-auto sm:grid-cols-2">
                        {otherPosts.map((other) => {
                            const checked = post.relatedPostIds.includes(other.id);
                            return (
                                <label key={other.id} className="flex items-start gap-2 text-sm">
                                    <input
                                        type="checkbox"
                                        className="mt-1 accent-[#EE6A1A]"
                                        checked={checked}
                                        disabled={!checked && post.relatedPostIds.length >= 6}
                                        onChange={() => update({
                                            relatedPostIds: checked ? post.relatedPostIds.filter((id) => id !== other.id) : [...post.relatedPostIds, other.id],
                                        })}
                                    />
                                    <span>{other.title}</span>
                                </label>
                            );
                        })}
                    </div>
                </Panel>
            )}

            <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t border-[#EADFCF] bg-[#FAF6EF]/95 py-4 backdrop-blur">
                <select
                    aria-label="Status"
                    value={post.status}
                    onChange={(e) => update({ status: e.target.value as PostInput["status"] })}
                    className="rounded-lg border border-[#D9CBB6] bg-white px-3 py-2.5 text-sm font-semibold"
                >
                    <option value="draft">Draft (hidden)</option>
                    <option value="published">Published</option>
                </select>
                <button type="submit" disabled={pending} className="rounded-lg bg-[#EE6A1A] px-5 py-2.5 font-bold text-white transition hover:bg-[#D45A10] disabled:opacity-60">
                    {pending ? "Saving…" : isNew ? "Create post" : "Save changes"}
                </button>
                {!isNew && initialPost.status === "published" && (
                    <Link href={`/blog/${initialPost.originalId}`} target="_blank" className="text-sm text-[#5A3A2C] hover:underline">View on site ↗</Link>
                )}
                {message && (
                    <p role="status" className={message.status === "success" ? "text-sm text-green-700" : "text-sm text-red-700"}>{message.message}</p>
                )}
            </div>
        </form>
    );
}
