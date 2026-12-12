"use client";

import { useState } from "react";
import { saveContactAction, saveFeaturesAction, saveNavigationAction, saveReviewsAction } from "@/app/admin/section-actions";
import { Field, HIGHLIGHT_HINT, ItemControls, Panel, SaveBar, inputClass, linesToList, smallButton, useJsonAction } from "@/components/admin/form-kit";
import { ImageField } from "@/components/admin/image-field";
import {
    DEFAULT_CONTACT,
    DEFAULT_FEATURES,
    DEFAULT_NAVIGATION,
    DEFAULT_REVIEWS,
    REVIEW_COLORS,
    type ContactContent,
    type FeaturesContent,
    type LinkItem,
    type NavigationContent,
    type ReviewsContent,
} from "@/lib/cms/sections";
import { cn } from "@/lib/utils";

// ---------- Features ----------

// Bullets are edited as one line each, so the editor keeps them as text.
type SlideDraft = Omit<FeaturesContent["slides"][number], "bullets"> & { bullets: string };
const toSlideDrafts = (content: FeaturesContent): SlideDraft[] => content.slides.map((s) => ({ ...s, bullets: s.bullets.join("\n") }));

export function FeaturesEditor({ content }: { content: FeaturesContent }) {
    const [label, setLabel] = useState(content.label);
    const [heading, setHeading] = useState(content.heading);
    const [slides, setSlides] = useState<SlideDraft[]>(() => toSlideDrafts(content));
    const { state, errors, pending, submit } = useJsonAction(saveFeaturesAction);
    const updateSlide = (i: number, patch: Partial<SlideDraft>) => setSlides((prev) => prev.map((s, j) => (j === i ? { ...s, ...patch } : s)));

    return (
        <form
            className="mt-6 space-y-6"
            onSubmit={(e) => submit(e, { label, heading, slides: slides.map((s) => ({ ...s, bullets: linesToList(s.bullets) })) })}
        >
            <Panel title="Heading">
                <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
                    <Field label="Small label" error={errors.label}>
                        <input value={label} onChange={(e) => setLabel(e.target.value)} className={inputClass} />
                    </Field>
                    <Field label="Heading" error={errors.heading} hint={HIGHLIGHT_HINT}>
                        <input value={heading} onChange={(e) => setHeading(e.target.value)} className={inputClass} />
                    </Field>
                </div>
            </Panel>
            <Panel title="Slides" description="Shown one after another as visitors scroll. Up to 6." error={errors.slides}>
                {slides.map((slide, i) => (
                    <div key={i} className="rounded-xl border border-[#F1E7DA] bg-[#FFFCF7] p-4">
                        <div className="mb-3 flex items-center justify-between gap-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-[#B4560A]">Slide {i + 1}</span>
                            <ItemControls list={slides} index={i} onChange={setSlides} />
                        </div>
                        <div className="space-y-3">
                            <Field label="Title" error={errors[`slides.${i}.title`]}>
                                <input value={slide.title} onChange={(e) => updateSlide(i, { title: e.target.value })} className={inputClass} />
                            </Field>
                            <Field label="Description" error={errors[`slides.${i}.description`]}>
                                <textarea rows={3} value={slide.description} onChange={(e) => updateSlide(i, { description: e.target.value })} className={inputClass} />
                            </Field>
                            <div className="grid gap-3 sm:grid-cols-2">
                                <Field label="Line above the bullets" optional error={errors[`slides.${i}.subtitle`]}>
                                    <input value={slide.subtitle} onChange={(e) => updateSlide(i, { subtitle: e.target.value })} className={inputClass} />
                                </Field>
                                <Field label="Bullet points" optional error={errors[`slides.${i}.bullets`]} hint="One per line.">
                                    <textarea rows={3} value={slide.bullets} onChange={(e) => updateSlide(i, { bullets: e.target.value })} className={inputClass} />
                                </Field>
                            </div>
                            <ImageField label="Image" value={slide.image} onChange={(image) => updateSlide(i, { image })} error={errors[`slides.${i}.image`]} previewClassName="object-contain bg-gray-50" />
                        </div>
                    </div>
                ))}
                <button
                    type="button"
                    className={smallButton}
                    disabled={slides.length >= 6}
                    onClick={() => setSlides([...slides, { title: "", description: "", subtitle: "", bullets: "", image: "" }])}
                >
                    + Add slide
                </button>
            </Panel>
            <SaveBar
                state={state}
                pending={pending}
                viewHref="/#features"
                onRestore={() => { setLabel(DEFAULT_FEATURES.label); setHeading(DEFAULT_FEATURES.heading); setSlides(toSlideDrafts(DEFAULT_FEATURES)); }}
            />
        </form>
    );
}

// ---------- Reviews ----------

export function ReviewsEditor({ content }: { content: ReviewsContent }) {
    const [value, setValue] = useState<ReviewsContent>(content);
    const { state, errors, pending, submit } = useJsonAction(saveReviewsAction);
    const updateReview = (i: number, patch: Partial<ReviewsContent["reviews"][number]>) =>
        setValue((prev) => ({ ...prev, reviews: prev.reviews.map((r, j) => (j === i ? { ...r, ...patch } : r)) }));

    return (
        <form className="mt-6 space-y-6" onSubmit={(e) => submit(e, value)}>
            <Panel title="Heading">
                <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
                    <Field label="Small label" error={errors.label}>
                        <input value={value.label} onChange={(e) => setValue({ ...value, label: e.target.value })} className={inputClass} />
                    </Field>
                    <Field label="Heading" error={errors.heading} hint={HIGHLIGHT_HINT}>
                        <input value={value.heading} onChange={(e) => setValue({ ...value, heading: e.target.value })} className={inputClass} />
                    </Field>
                </div>
            </Panel>
            <Panel title="Reviews" description="The section's animation is built for exactly three cards; the middle one sits higher." error={errors.reviews}>
                <div className="grid gap-4 lg:grid-cols-3">
                    {value.reviews.map((review, i) => (
                        <div key={i} className="space-y-3 rounded-xl border border-[#F1E7DA] bg-[#FFFCF7] p-4">
                            <span className="text-xs font-bold uppercase tracking-wider text-[#B4560A]">{["Left", "Middle", "Right"][i]} card</span>
                            <Field label="Title" error={errors[`reviews.${i}.title`]}>
                                <input value={review.title} onChange={(e) => updateReview(i, { title: e.target.value })} className={inputClass} />
                            </Field>
                            <Field label="Review" error={errors[`reviews.${i}.text`]} hint="About 5 lines show on the card.">
                                <textarea rows={5} value={review.text} onChange={(e) => updateReview(i, { text: e.target.value })} className={inputClass} />
                            </Field>
                            <Field label="Name" error={errors[`reviews.${i}.author`]}>
                                <input value={review.author} onChange={(e) => updateReview(i, { author: e.target.value })} className={inputClass} />
                            </Field>
                            <Field label="Role" optional error={errors[`reviews.${i}.role`]}>
                                <input value={review.role} onChange={(e) => updateReview(i, { role: e.target.value })} className={inputClass} />
                            </Field>
                            <Field label="Initials colour" error={errors[`reviews.${i}.avatarColor`]}>
                                <div className="mt-1 flex items-center gap-2">
                                    <span className={cn("grid size-9 shrink-0 place-items-center rounded-full text-xs font-bold text-white", review.avatarColor)}>
                                        {review.author.split(" ").map((n) => n[0]).join("")}
                                    </span>
                                    <select value={review.avatarColor} onChange={(e) => updateReview(i, { avatarColor: e.target.value })} className={inputClass.replace("mt-1 ", "")}>
                                        {REVIEW_COLORS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                                    </select>
                                </div>
                            </Field>
                        </div>
                    ))}
                </div>
            </Panel>
            <SaveBar state={state} pending={pending} onRestore={() => setValue(DEFAULT_REVIEWS)} />
        </form>
    );
}

// ---------- Contact ----------

type ContactDraft = Omit<ContactContent, "sources"> & { sources: string };

export function ContactEditor({ content }: { content: ContactContent }) {
    const [value, setValue] = useState<ContactDraft>({ ...content, sources: content.sources.join("\n") });
    const { state, errors, pending, submit } = useJsonAction(saveContactAction);
    const set = (patch: Partial<ContactDraft>) => setValue((prev) => ({ ...prev, ...patch }));

    return (
        <form className="mt-6 space-y-6" onSubmit={(e) => submit(e, { ...value, sources: linesToList(value.sources) })}>
            <Panel title="Section text">
                <Field label="Small label" error={errors.label}>
                    <input value={value.label} onChange={(e) => set({ label: e.target.value })} className={inputClass + " max-w-xs"} />
                </Field>
                <Field label="Heading" error={errors.heading} hint={HIGHLIGHT_HINT}>
                    <textarea rows={2} value={value.heading} onChange={(e) => set({ heading: e.target.value })} className={inputClass} />
                </Field>
                <Field label="Text under the heading" error={errors.subtext}>
                    <textarea rows={2} value={value.subtext} onChange={(e) => set({ subtext: e.target.value })} className={inputClass} />
                </Field>
                <Field label="“Known us from” options" optional error={errors.sources} hint="One per line. The visitor's choice is sent with their details.">
                    <textarea rows={6} value={value.sources} onChange={(e) => set({ sources: e.target.value })} className={inputClass + " max-w-xs"} />
                </Field>
            </Panel>
            <Panel title="Thank-you message" description="Shown after someone submits the form.">
                <Field label="Heading" error={errors.thankYouHeading} hint={HIGHLIGHT_HINT}>
                    <textarea rows={2} value={value.thankYouHeading} onChange={(e) => set({ thankYouHeading: e.target.value })} className={inputClass} />
                </Field>
                <Field label="Message" error={errors.thankYouText}>
                    <textarea rows={3} value={value.thankYouText} onChange={(e) => set({ thankYouText: e.target.value })} className={inputClass} />
                </Field>
            </Panel>
            <SaveBar
                state={state}
                pending={pending}
                viewHref="/#contact"
                onRestore={() => setValue({ ...DEFAULT_CONTACT, sources: DEFAULT_CONTACT.sources.join("\n") })}
            />
        </form>
    );
}

// ---------- Navigation and footer ----------

function LinkList({ title, description, links, onChange, max, errors, prefix }: {
    title: string; description?: string; links: LinkItem[]; onChange: (links: LinkItem[]) => void; max: number; errors: Record<string, string>; prefix: string;
}) {
    return (
        <Panel title={title} description={description} error={errors[prefix]}>
            {links.map((link, i) => (
                <div key={i} className="grid items-start gap-3 sm:grid-cols-[1fr_1.4fr_auto]">
                    <Field label={i === 0 ? "Label" : ""} error={errors[`${prefix}.${i}.label`]}>
                        <input aria-label={`Link ${i + 1} label`} value={link.label} onChange={(e) => onChange(links.map((l, j) => (j === i ? { ...l, label: e.target.value } : l)))} className={inputClass} />
                    </Field>
                    <Field label={i === 0 ? "Goes to" : ""} error={errors[`${prefix}.${i}.href`]}>
                        <input aria-label={`Link ${i + 1} address`} value={link.href} onChange={(e) => onChange(links.map((l, j) => (j === i ? { ...l, href: e.target.value } : l)))} className={inputClass} />
                    </Field>
                    <div className={i === 0 ? "sm:pt-7" : "sm:pt-1.5"}>
                        <ItemControls list={links} index={i} onChange={onChange} />
                    </div>
                </div>
            ))}
            <button type="button" className={smallButton} disabled={links.length >= max} onClick={() => onChange([...links, { label: "", href: "/" }])}>
                + Add link
            </button>
        </Panel>
    );
}

export function NavigationEditor({ content }: { content: NavigationContent }) {
    const [value, setValue] = useState<NavigationContent>(content);
    const { state, errors, pending, submit } = useJsonAction(saveNavigationAction);
    const set = (patch: Partial<NavigationContent>) => setValue((prev) => ({ ...prev, ...patch }));
    const setSocial = (patch: Partial<NavigationContent["social"]>) => setValue((prev) => ({ ...prev, social: { ...prev.social, ...patch } }));

    return (
        <form className="mt-6 space-y-6" onSubmit={(e) => submit(e, value)}>
            <LinkList
                title="Top menu"
                description="Up to 8 links. A link to /research keeps its Learn Investment dropdown."
                links={value.navLinks}
                onChange={(navLinks) => set({ navLinks })}
                max={8}
                errors={errors}
                prefix="navLinks"
            />
            <Panel title="Footer text">
                <Field label="About text" error={errors.footerText}>
                    <textarea rows={3} value={value.footerText} onChange={(e) => set({ footerText: e.target.value })} className={inputClass} />
                </Field>
                <Field label="Copyright line" error={errors.copyright}>
                    <input value={value.copyright} onChange={(e) => set({ copyright: e.target.value })} className={inputClass + " max-w-sm"} />
                </Field>
            </Panel>
            <LinkList title="Footer links" description="Up to 10." links={value.footerLinks} onChange={(footerLinks) => set({ footerLinks })} max={10} errors={errors} prefix="footerLinks" />
            <Panel title="Social links" description="Leave a box blank to hide that icon. The app-store icons always show.">
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="LinkedIn" optional error={errors["social.linkedin"]}>
                        <input value={value.social.linkedin} onChange={(e) => setSocial({ linkedin: e.target.value })} placeholder="https://www.linkedin.com/company/…" className={inputClass} />
                    </Field>
                    <Field label="Facebook" optional error={errors["social.facebook"]}>
                        <input value={value.social.facebook} onChange={(e) => setSocial({ facebook: e.target.value })} placeholder="https://www.facebook.com/…" className={inputClass} />
                    </Field>
                    <Field label="Instagram" optional error={errors["social.instagram"]}>
                        <input value={value.social.instagram} onChange={(e) => setSocial({ instagram: e.target.value })} placeholder="https://www.instagram.com/…" className={inputClass} />
                    </Field>
                    <Field label="Email address" optional error={errors["social.email"]}>
                        <input type="email" value={value.social.email} onChange={(e) => setSocial({ email: e.target.value })} className={inputClass} />
                    </Field>
                </div>
            </Panel>
            <SaveBar state={state} pending={pending} onRestore={() => setValue(DEFAULT_NAVIGATION)} />
        </form>
    );
}
