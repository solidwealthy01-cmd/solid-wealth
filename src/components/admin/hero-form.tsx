"use client";

import { type FormEvent, useActionState, useState, startTransition } from "react";
import { type FormState, saveHeroAction } from "@/app/admin/actions";
import { DEFAULT_HERO, type HeroContent } from "@/lib/cms/hero";

const initial: FormState = { status: "idle" };

// Flat "group.field" keys so one state object drives every input and the
// names match what the server action reads.
type Values = Record<string, string>;

function flatten(hero: HeroContent): Values {
    const out: Values = {};
    for (const [key, value] of Object.entries(hero)) {
        if (typeof value === "string") out[key] = value;
        else for (const [sub, subValue] of Object.entries(value)) out[`${key}.${sub}`] = subValue as string;
    }
    return out;
}

type FieldSpec = { name: string; label: string; hint?: string; multiline?: boolean; optional?: boolean };

const GROUPS: { title: string; description?: string; fields: FieldSpec[] }[] = [
    {
        title: "Headline",
        fields: [
            { name: "headlineLead", label: "Headline, first line", hint: "Shown in the orange gradient." },
            { name: "headlineHighlight", label: "Headline, second line", hint: "Shown in dark brown under the first line.", optional: true },
            { name: "subtext", label: "Text under the headline", multiline: true },
        ],
    },
    {
        title: "Buttons",
        fields: [
            { name: "primaryCta.label", label: "Main button text" },
            { name: "primaryCta.href", label: "Main button link", hint: "e.g. /#contact or /calculators" },
            { name: "secondaryCta.label", label: "Second button text" },
            { name: "secondaryCta.href", label: "Second button link" },
        ],
    },
    {
        title: "Floating cards",
        description: "Example figures on the cards around the phone.",
        fields: [
            { name: "portfolioCard.label", label: "Portfolio card — label" },
            { name: "portfolioCard.value", label: "Portfolio card — value" },
            { name: "portfolioCard.change", label: "Portfolio card — change", optional: true },
            { name: "sipCard.amount", label: "SIP pill — monthly amount" },
        ],
    },
    {
        title: "Bottom of the hero",
        fields: [
            { name: "strip.disclaimer", label: "Disclaimer", hint: "Shown after \"Example figures shown for illustration.\"", multiline: true, optional: true },
        ],
    },
];

// Saved by the server action but not shown by the current hero design. They
// are sent back unchanged so the saved content stays complete.
const HIDDEN_FIELDS = ["eyebrow", "sipCard.label", "sipCard.caption", "portfolioCard.caption", "strip.title", "strip.text"];

const inputClass =
    "mt-1 w-full rounded-lg border border-[#D9CBB6] bg-white px-3 py-2 text-sm outline-none focus:border-[#EE6A1A] focus:ring-2 focus:ring-[#EE6A1A]/20";

export function HeroForm({ hero }: { hero: HeroContent }) {
    const [values, setValues] = useState<Values>(() => flatten(hero));
    const [state, action, pending] = useActionState(saveHeroAction, initial);

    // Submitted by hand rather than through <form action>, because React resets
    // an action form after every submit and a failed save would wipe the edits.
    const onSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startTransition(() => action(formData));
    };

    const set = (name: string, value: string) => setValues((prev) => ({ ...prev, [name]: value }));

    return (
        <form onSubmit={onSubmit} className="mt-6 space-y-6">
            <div className="rounded-2xl bg-[#FFF4DD] p-6 text-[#3B1A0E]">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#B4560A]">Preview</p>
                <p className="mt-3 text-3xl font-black uppercase leading-tight tracking-tight">
                    <span className="block bg-gradient-to-b from-[#FBA83A] to-[#C8541A] bg-clip-text text-transparent">{values.headlineLead}</span>
                    <span className="block">{values.headlineHighlight}</span>
                </p>
                <p className="mt-2 max-w-prose text-sm text-[#5A3A2C]">{values.subtext}</p>
            </div>

            {HIDDEN_FIELDS.map((name) => (
                <input key={name} type="hidden" name={name} value={values[name] ?? ""} />
            ))}

            {GROUPS.map((group) => (
                <fieldset key={group.title} className="rounded-2xl border border-[#EADFCF] bg-white p-5">
                    <legend className="px-1 text-sm font-bold">{group.title}</legend>
                    {group.description && <p className="mb-3 text-xs text-[#7A5A4A]">{group.description}</p>}
                    <div className="grid gap-4 sm:grid-cols-2">
                        {group.fields.map((field) => {
                            const error = state.fieldErrors?.[field.name];
                            return (
                                <label key={field.name} className={field.multiline ? "block sm:col-span-2" : "block"}>
                                    <span className="text-sm font-semibold">
                                        {field.label}
                                        {field.optional && <span className="font-normal text-[#A89584]"> (optional)</span>}
                                    </span>
                                    {field.multiline ? (
                                        <textarea name={field.name} rows={3} value={values[field.name] ?? ""} onChange={(e) => set(field.name, e.target.value)} className={inputClass} />
                                    ) : (
                                        <input name={field.name} value={values[field.name] ?? ""} onChange={(e) => set(field.name, e.target.value)} className={inputClass} />
                                    )}
                                    {error ? (
                                        <span className="mt-1 block text-xs text-red-700">{error}</span>
                                    ) : field.hint ? (
                                        <span className="mt-1 block text-xs text-[#7A5A4A]">{field.hint}</span>
                                    ) : null}
                                </label>
                            );
                        })}
                    </div>
                </fieldset>
            ))}

            <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t border-[#EADFCF] bg-[#FAF6EF]/95 py-4 backdrop-blur">
                <button type="submit" disabled={pending} className="rounded-lg bg-[#EE6A1A] px-5 py-2.5 font-bold text-white transition hover:bg-[#D45A10] disabled:opacity-60">
                    {pending ? "Saving…" : "Save changes"}
                </button>
                <button
                    type="button"
                    onClick={() => setValues(flatten(DEFAULT_HERO))}
                    className="rounded-lg border border-[#D9CBB6] px-4 py-2.5 text-sm font-semibold text-[#5A3A2C] hover:bg-white"
                >
                    Restore original text
                </button>
                {state.status !== "idle" && (
                    <p role="status" className={state.status === "success" ? "text-sm text-green-700" : "text-sm text-red-700"}>
                        {state.message}
                    </p>
                )}
            </div>
        </form>
    );
}
