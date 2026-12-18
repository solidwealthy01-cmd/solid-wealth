"use client";

import { useState } from "react";
import { saveHeroAction } from "@/app/admin/section-actions";
import { Field, ItemControls, Panel, SaveBar, inputClass, smallButton, useJsonAction } from "@/components/admin/form-kit";
import { DEFAULT_HERO, HERO_GOAL_TONES, HERO_ICONS, HERO_LIMITS, type HeroContent } from "@/lib/cms/hero";

// Numbers are edited as text so a half-typed value is not lost; the save
// action checks them.
type Draft = Omit<HeroContent, "investedCard" | "phone"> & {
    investedCard: Omit<HeroContent["investedCard"], "bars"> & { bars: string };
    phone: Omit<HeroContent["phone"], "progress"> & { progress: string };
};

const toDraft = (hero: HeroContent): Draft => ({
    ...hero,
    investedCard: { ...hero.investedCard, bars: hero.investedCard.bars.join(", ") },
    phone: { ...hero.phone, progress: String(hero.phone.progress) },
});

const fromDraft = (draft: Draft) => ({
    ...draft,
    investedCard: { ...draft.investedCard, bars: draft.investedCard.bars.split(/[\s,]+/).filter(Boolean) },
    phone: { ...draft.phone, progress: draft.phone.progress.trim() },
});

const subtle = "rounded-xl border border-[#F1E7DA] bg-[#FFFCF7] p-4";
const selectClass = inputClass;

export function HeroForm({ hero }: { hero: HeroContent }) {
    const [draft, setDraft] = useState<Draft>(() => toDraft(hero));
    const { state, errors, pending, submit } = useJsonAction(saveHeroAction);

    // Shallow-merge one group, e.g. set("phone", { badge }).
    const set = <K extends keyof Draft>(key: K, patch: Draft[K] extends object ? Partial<Draft[K]> : Draft[K]) =>
        setDraft((prev) => ({
            ...prev,
            [key]: typeof prev[key] === "object" && !Array.isArray(prev[key]) ? { ...(prev[key] as object), ...(patch as object) } : patch,
        }));
    const goals = draft.phone.goals;
    const setGoals = (next: Draft["phone"]["goals"]) => set("phone", { goals: next });
    const setCategories = (next: Draft["categories"]) => setDraft((prev) => ({ ...prev, categories: next }));
    const barErrors = Object.entries(errors).filter(([k]) => k.startsWith("investedCard.bars")).map(([, v]) => v);

    return (
        <form className="mt-6 space-y-6" onSubmit={(e) => submit(e, fromDraft(draft))}>
            <div className="rounded-2xl bg-[linear-gradient(180deg,#fff4dd,#ffecd0)] p-6 text-center text-[#3B1A0E]">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#B4560A]">Preview</p>
                <p className="mt-3 text-3xl font-black uppercase leading-[0.95] tracking-tight">
                    <span className="block bg-gradient-to-b from-[#FBA83A] to-[#C8541A] bg-clip-text text-transparent">{draft.headlineLead}</span>
                    {draft.headlineHighlight && <span className="block">{draft.headlineHighlight}</span>}
                </p>
                <p className="mx-auto mt-3 max-w-prose text-sm font-semibold">{draft.subtext}</p>
            </div>

            <Panel title="Headline">
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="First line" hint="Orange gradient, shown in capitals." error={errors.headlineLead}>
                        <input value={draft.headlineLead} onChange={(e) => set("headlineLead", e.target.value)} className={inputClass} />
                    </Field>
                    <Field label="Second line" optional hint="Dark brown, under the first line." error={errors.headlineHighlight}>
                        <input value={draft.headlineHighlight} onChange={(e) => set("headlineHighlight", e.target.value)} className={inputClass} />
                    </Field>
                </div>
                <Field label="Text under the headline" error={errors.subtext}>
                    <textarea rows={3} value={draft.subtext} onChange={(e) => set("subtext", e.target.value)} className={inputClass} />
                </Field>
            </Panel>

            <Panel title="Buttons">
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Orange button text" error={errors["primaryCta.label"]}>
                        <input value={draft.primaryCta.label} onChange={(e) => set("primaryCta", { label: e.target.value })} className={inputClass} />
                    </Field>
                    <Field label="Orange button link" hint="e.g. /#contact or /calculators" error={errors["primaryCta.href"]}>
                        <input value={draft.primaryCta.href} onChange={(e) => set("primaryCta", { href: e.target.value })} className={inputClass} />
                    </Field>
                    <Field label="Dark button text" error={errors["secondaryCta.label"]}>
                        <input value={draft.secondaryCta.label} onChange={(e) => set("secondaryCta", { label: e.target.value })} className={inputClass} />
                    </Field>
                    <Field label="Dark button link" error={errors["secondaryCta.href"]}>
                        <input value={draft.secondaryCta.href} onChange={(e) => set("secondaryCta", { href: e.target.value })} className={inputClass} />
                    </Field>
                </div>
            </Panel>

            <Panel title="Phone screen" description="The example plan shown on the phone in the middle.">
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Badge at the top" hint="Shown in capitals." error={errors["phone.badge"]}>
                        <input value={draft.phone.badge} onChange={(e) => set("phone", { badge: e.target.value })} className={inputClass} />
                    </Field>
                    <Field label="Heading" hint="Shown in capitals." error={errors["phone.heading"]}>
                        <input value={draft.phone.heading} onChange={(e) => set("phone", { heading: e.target.value })} className={inputClass} />
                    </Field>
                    <Field label="Ring progress (%)" hint="0 to 100. Fills the orange ring." error={errors["phone.progress"]}>
                        <input inputMode="numeric" value={draft.phone.progress} onChange={(e) => set("phone", { progress: e.target.value })} className={inputClass} />
                    </Field>
                    <Field label="Amount next to the ring" error={errors["phone.amount"]}>
                        <input value={draft.phone.amount} onChange={(e) => set("phone", { amount: e.target.value })} className={inputClass} />
                    </Field>
                    <Field label="Caption under the amount" error={errors["phone.amountCaption"]}>
                        <input value={draft.phone.amountCaption} onChange={(e) => set("phone", { amountCaption: e.target.value })} className={inputClass} />
                    </Field>
                </div>
                <div className="space-y-3">
                    <p className="text-sm font-semibold">
                        Goals <span className="font-normal text-[#A89584]">(up to {HERO_LIMITS.goals.max}, the phone shows no more)</span>
                    </p>
                    {errors["phone.goals"] && <p className="text-xs text-red-700">{errors["phone.goals"]}</p>}
                    {goals.map((goal, i) => (
                        <div key={i} className={subtle}>
                            <div className="mb-3 flex items-center justify-between gap-2">
                                <span className="text-xs font-bold uppercase tracking-wider text-[#B4560A]">Goal {i + 1}</span>
                                <ItemControls list={goals} index={i} onChange={setGoals} min={HERO_LIMITS.goals.min} />
                            </div>
                            <div className="grid gap-3 sm:grid-cols-3">
                                <Field label="Name" error={errors[`phone.goals.${i}.name`]}>
                                    <input value={goal.name} onChange={(e) => setGoals(goals.map((g, j) => (j === i ? { ...g, name: e.target.value } : g)))} className={inputClass} />
                                </Field>
                                <Field label="Status" error={errors[`phone.goals.${i}.status`]}>
                                    <input value={goal.status} onChange={(e) => setGoals(goals.map((g, j) => (j === i ? { ...g, status: e.target.value } : g)))} className={inputClass} />
                                </Field>
                                <Field label="Status colour" error={errors[`phone.goals.${i}.tone`]}>
                                    <select
                                        value={goal.tone}
                                        onChange={(e) => setGoals(goals.map((g, j) => (j === i ? { ...g, tone: e.target.value as typeof g.tone } : g)))}
                                        className={selectClass}
                                    >
                                        {HERO_GOAL_TONES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                                    </select>
                                </Field>
                            </div>
                        </div>
                    ))}
                    <button
                        type="button"
                        className={smallButton}
                        disabled={goals.length >= HERO_LIMITS.goals.max}
                        onClick={() => setGoals([...goals, { name: "", status: "", tone: "good" }])}
                    >
                        + Add goal
                    </button>
                </div>
            </Panel>

            <Panel title="Floating cards" description="Example figures on the cards around the phone.">
                <div className={subtle}>
                    <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#B4560A]">Portfolio card (top left)</p>
                    <div className="grid gap-3 sm:grid-cols-3">
                        <Field label="Label" error={errors["portfolioCard.label"]}>
                            <input value={draft.portfolioCard.label} onChange={(e) => set("portfolioCard", { label: e.target.value })} className={inputClass} />
                        </Field>
                        <Field label="Value" error={errors["portfolioCard.value"]}>
                            <input value={draft.portfolioCard.value} onChange={(e) => set("portfolioCard", { value: e.target.value })} className={inputClass} />
                        </Field>
                        <Field label="Change badge" optional hint="e.g. +20.5%" error={errors["portfolioCard.change"]}>
                            <input value={draft.portfolioCard.change} onChange={(e) => set("portfolioCard", { change: e.target.value })} className={inputClass} />
                        </Field>
                    </div>
                </div>
                <div className={subtle}>
                    <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#B4560A]">SIP pill (left)</p>
                    <div className="grid gap-3 sm:grid-cols-3">
                        <Field label="Amount" error={errors["sipCard.amount"]}>
                            <input value={draft.sipCard.amount} onChange={(e) => set("sipCard", { amount: e.target.value })} className={inputClass} />
                        </Field>
                        <Field label="Period" optional hint="e.g. /month" error={errors["sipCard.period"]}>
                            <input value={draft.sipCard.period} onChange={(e) => set("sipCard", { period: e.target.value })} className={inputClass} />
                        </Field>
                        <Field label="Dark tag" optional hint="e.g. SIP" error={errors["sipCard.tag"]}>
                            <input value={draft.sipCard.tag} onChange={(e) => set("sipCard", { tag: e.target.value })} className={inputClass} />
                        </Field>
                    </div>
                </div>
                <div className={subtle}>
                    <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#B4560A]">Chart card (right)</p>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Label" error={errors["investedCard.label"]}>
                            <input value={draft.investedCard.label} onChange={(e) => set("investedCard", { label: e.target.value })} className={inputClass} />
                        </Field>
                        <Field label="Value" error={errors["investedCard.value"]}>
                            <input value={draft.investedCard.value} onChange={(e) => set("investedCard", { value: e.target.value })} className={inputClass} />
                        </Field>
                        <Field
                            label="Bar heights"
                            className="sm:col-span-2"
                            hint={`${HERO_LIMITS.bars.min} to ${HERO_LIMITS.bars.max} numbers from ${HERO_LIMITS.bars.low} to ${HERO_LIMITS.bars.high}, separated by commas. The tallest bar is drawn darkest.`}
                            error={errors["investedCard.bars"] ?? barErrors[0]}
                        >
                            <input value={draft.investedCard.bars} onChange={(e) => set("investedCard", { bars: e.target.value })} className={inputClass} />
                        </Field>
                    </div>
                </div>
                <div className={subtle}>
                    <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#B4560A]">Green chip (top right)</p>
                    <Field label="Text" optional hint="Leave empty to hide the chip." error={errors.gainChip}>
                        <input value={draft.gainChip} onChange={(e) => set("gainChip", e.target.value)} className={inputClass} />
                    </Field>
                </div>
            </Panel>

            <Panel title="Fund types" description={`The row on the orange band. Up to ${HERO_LIMITS.categories.max}.`} error={errors.categories}>
                {draft.categories.map((category, i) => (
                    <div key={i} className="flex flex-wrap items-end gap-3">
                        <Field label={`Fund type ${i + 1}`} className="min-w-[180px] flex-1" error={errors[`categories.${i}.label`]}>
                            <input
                                value={category.label}
                                onChange={(e) => setCategories(draft.categories.map((c, j) => (j === i ? { ...c, label: e.target.value } : c)))}
                                className={inputClass}
                            />
                        </Field>
                        <Field label="Icon" className="w-44" error={errors[`categories.${i}.icon`]}>
                            <select
                                value={category.icon}
                                onChange={(e) => setCategories(draft.categories.map((c, j) => (j === i ? { ...c, icon: e.target.value as typeof c.icon } : c)))}
                                className={selectClass}
                            >
                                {HERO_ICONS.map((icon) => <option key={icon.value} value={icon.value}>{icon.label}</option>)}
                            </select>
                        </Field>
                        <div className="pb-2">
                            <ItemControls list={draft.categories} index={i} onChange={setCategories} min={HERO_LIMITS.categories.min} />
                        </div>
                    </div>
                ))}
                <button
                    type="button"
                    className={smallButton}
                    disabled={draft.categories.length >= HERO_LIMITS.categories.max}
                    onClick={() => setCategories([...draft.categories, { label: "", icon: "trend" }])}
                >
                    + Add fund type
                </button>
            </Panel>

            <Panel title="Bottom of the hero" description="Small text in the cream tab at the bottom. The note is shown first, then the disclaimer.">
                <Field label="Note" optional error={errors["strip.note"]}>
                    <input value={draft.strip.note} onChange={(e) => set("strip", { note: e.target.value })} className={inputClass} />
                </Field>
                <Field label="Disclaimer" optional error={errors["strip.disclaimer"]}>
                    <textarea rows={2} value={draft.strip.disclaimer} onChange={(e) => set("strip", { disclaimer: e.target.value })} className={inputClass} />
                </Field>
            </Panel>

            <SaveBar state={state} pending={pending} onRestore={() => setDraft(toDraft(DEFAULT_HERO))} />
        </form>
    );
}
