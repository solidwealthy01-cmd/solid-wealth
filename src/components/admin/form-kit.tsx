"use client";

import { type FormEvent, type ReactNode, startTransition, useActionState } from "react";
import type { FormState } from "@/app/admin/actions";
import { cn } from "@/lib/utils";

export const inputClass =
    "mt-1 w-full rounded-lg border border-[#D9CBB6] bg-white px-3 py-2 text-sm outline-none focus:border-[#EE6A1A] focus:ring-2 focus:ring-[#EE6A1A]/20";
export const smallButton =
    "rounded-md border border-[#D9CBB6] px-2 py-1 text-xs font-semibold text-[#5A3A2C] hover:bg-[#FAF6EF] disabled:opacity-40";

export const HIGHLIGHT_HINT = "Wrap words in *asterisks* to make them orange. Press Enter for a new line.";

export function Field({ label, hint, error, optional, className, children }: {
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

export function Panel({ title, description, error, children }: { title: string; description?: string; error?: string; children: ReactNode }) {
    return (
        <section className="rounded-2xl border border-[#EADFCF] bg-white p-5">
            <h2 className="text-sm font-bold">{title}</h2>
            {description && <p className="mt-0.5 text-xs text-[#7A5A4A]">{description}</p>}
            {error && <p className="mt-1 text-xs text-red-700">{error}</p>}
            <div className="mt-4 space-y-4">{children}</div>
        </section>
    );
}

export function move<T>(list: T[], from: number, to: number): T[] {
    if (to < 0 || to >= list.length) return list;
    const next = [...list];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    return next;
}

// Up / down / remove buttons for one item of an editable list.
export function ItemControls<T>({ list, index, onChange, min = 1 }: { list: T[]; index: number; onChange: (next: T[]) => void; min?: number }) {
    return (
        <div className="flex gap-1.5">
            <button type="button" className={smallButton} disabled={index === 0} onClick={() => onChange(move(list, index, index - 1))}>↑</button>
            <button type="button" className={smallButton} disabled={index === list.length - 1} onClick={() => onChange(move(list, index, index + 1))}>↓</button>
            <button type="button" className={cn(smallButton, "text-red-700")} disabled={list.length <= min} onClick={() => onChange(list.filter((_, i) => i !== index))}>
                Remove
            </button>
        </div>
    );
}

export function linesToList(text: string): string[] {
    return text.split("\n").map((line) => line.trim()).filter(Boolean);
}

const idle: FormState = { status: "idle" };

// Wires an editor to its server action: the value is sent as one JSON field,
// submitted by hand so a failed save keeps the edits in the form.
export function useJsonAction(action: (prev: FormState, formData: FormData) => Promise<FormState>) {
    const [state, dispatch, pending] = useActionState(action, idle);
    const submit = (event: FormEvent<HTMLFormElement>, value: unknown) => {
        event.preventDefault();
        const formData = new FormData();
        formData.set("content", JSON.stringify(value));
        startTransition(() => dispatch(formData));
    };
    return { state, errors: state.fieldErrors ?? {}, pending, submit };
}

export function SaveBar({ state, pending, onRestore, viewHref = "/" }: { state: FormState; pending: boolean; onRestore: () => void; viewHref?: string }) {
    return (
        <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t border-[#EADFCF] bg-[#FAF6EF]/95 py-4 backdrop-blur">
            <button type="submit" disabled={pending} className="rounded-lg bg-[#EE6A1A] px-5 py-2.5 font-bold text-white transition hover:bg-[#D45A10] disabled:opacity-60">
                {pending ? "Saving…" : "Save changes"}
            </button>
            <button type="button" onClick={onRestore} className="rounded-lg border border-[#D9CBB6] px-4 py-2.5 text-sm font-semibold text-[#5A3A2C] hover:bg-white">
                Restore original text
            </button>
            <a href={viewHref} target="_blank" className="text-sm text-[#5A3A2C] hover:underline">View on site ↗</a>
            {state.status !== "idle" && (
                <p role="status" className={state.status === "success" ? "text-sm text-green-700" : "text-sm text-red-700"}>{state.message}</p>
            )}
        </div>
    );
}
