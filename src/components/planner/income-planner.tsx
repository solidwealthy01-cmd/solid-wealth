"use client";

// The /income-plan page's tool area: a rail of seven tools on the left and the
// chosen tool on the right, in the "planner" calculator theme. The tools are the
// same components the calculators pages use; only the look differs.

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ArrowLeftRight, Banknote, CalendarClock, Landmark, Percent, Sprout, Target } from "lucide-react";
import { CalcThemeProvider } from "@/components/calculators/calc-ui";
import { IncomePlanCalculator } from "@/components/calculators/income-plan-calculator";
import { FundCostsPanel, FundVsFdPanel, SipVsLumpPanel } from "@/components/toolkit/compare-panels";
import { GoalPanel, LumpPanel, SipPanel } from "@/components/toolkit/plan-panels";
import { PLANNER_TOOLS, type PlannerToolId } from "@/lib/planner-tools";
import { cn } from "@/lib/utils";

const ICONS: Record<PlannerToolId, ReactNode> = {
    income: <CalendarClock size={18} />,
    sip: <Sprout size={18} />,
    lump: <Banknote size={18} />,
    goal: <Target size={18} />,
    "sip-vs-lump": <ArrowLeftRight size={18} />,
    "fund-vs-fd": <Landmark size={18} />,
    "fund-costs": <Percent size={18} />,
};

function panelFor(id: PlannerToolId): ReactNode {
    switch (id) {
        case "income":
            return <IncomePlanCalculator />;
        case "sip":
            return <SipPanel />;
        case "lump":
            return <LumpPanel />;
        case "goal":
            return <GoalPanel />;
        case "sip-vs-lump":
            return <SipVsLumpPanel />;
        case "fund-vs-fd":
            return <FundVsFdPanel />;
        case "fund-costs":
            return <FundCostsPanel />;
    }
}

function toolFromHash(): PlannerToolId | null {
    if (typeof window === "undefined") return null;
    const id = window.location.hash.slice(1);
    return PLANNER_TOOLS.some((t) => t.id === id) ? (id as PlannerToolId) : null;
}

export function IncomePlanner() {
    const [active, setActive] = useState<PlannerToolId>("income");
    const tabRefs = useRef<Partial<Record<PlannerToolId, HTMLButtonElement | null>>>({});
    const index = PLANNER_TOOLS.findIndex((t) => t.id === active);
    const tool = PLANNER_TOOLS[index];

    // A link like /income-plan#fund-vs-fd opens that tool, and so does the back button.
    useEffect(() => {
        const sync = () => {
            const fromHash = toolFromHash();
            if (fromHash) setActive(fromHash);
        };
        sync();
        window.addEventListener("hashchange", sync);
        return () => window.removeEventListener("hashchange", sync);
    }, []);

    const choose = (id: PlannerToolId) => {
        setActive(id);
        // replaceState keeps the page where it is; setting location.hash would jump to an element.
        window.history.replaceState(null, "", id === "income" ? window.location.pathname : `#${id}`);
    };

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        let next = index;
        if (event.key === "ArrowDown" || event.key === "ArrowRight") next = (index + 1) % PLANNER_TOOLS.length;
        else if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = (index - 1 + PLANNER_TOOLS.length) % PLANNER_TOOLS.length;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = PLANNER_TOOLS.length - 1;
        else return;
        event.preventDefault();
        const id = PLANNER_TOOLS[next].id;
        choose(id);
        tabRefs.current[id]?.focus();
    };

    return (
        <div className="grid gap-6 lg:grid-cols-[264px_minmax(0,1fr)] lg:gap-8">
            {/* Tool rail: a scrolling row on phones, a sticky column on large screens */}
            <div className="min-w-0 lg:sticky lg:top-24 lg:self-start">
                <div
                    role="tablist"
                    aria-label="Planning tools"
                    onKeyDown={onKeyDown}
                    className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0"
                >
                    {(["Plan", "Compare"] as const).map((group) => (
                        <div key={group} role="presentation" className="flex shrink-0 gap-2 lg:flex-col lg:gap-1">
                            <span aria-hidden className="hidden px-3 pb-1 pt-4 font-mono text-[10px] uppercase tracking-[0.22em] text-slate-400 first:pt-0 lg:block">
                                {group}
                            </span>
                            {PLANNER_TOOLS.filter((t) => t.group === group).map((t) => {
                                const on = t.id === active;
                                return (
                                    <button
                                        key={t.id}
                                        ref={(el) => {
                                            tabRefs.current[t.id] = el;
                                        }}
                                        id={`planner-tab-${t.id}`}
                                        role="tab"
                                        type="button"
                                        aria-selected={on}
                                        aria-controls="planner-panel"
                                        tabIndex={on ? 0 : -1}
                                        onClick={() => choose(t.id)}
                                        className={cn(
                                            "group relative flex shrink-0 items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors lg:w-full lg:border-transparent",
                                            on ? "border-[#fe9800] bg-white shadow-sm lg:border-slate-200" : "border-slate-200 bg-white/60 hover:bg-white lg:bg-transparent",
                                        )}
                                    >
                                        <span aria-hidden className={cn("absolute inset-y-2 left-0 hidden w-0.5 rounded-full lg:block", on ? "bg-[#fe9800]" : "bg-transparent")} />
                                        <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-md", on ? "bg-[#fe9800] text-white" : "bg-slate-100 text-slate-500 group-hover:text-slate-900")}>
                                            {ICONS[t.id]}
                                        </span>
                                        <span className="min-w-0">
                                            <span className={cn("block whitespace-nowrap text-sm font-semibold", on ? "text-slate-900" : "text-slate-600")}>{t.label}</span>
                                            <span className="hidden text-[11px] leading-snug text-slate-400 lg:block">{t.blurb}</span>
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    ))}
                </div>
            </div>

            <div className="min-w-0 space-y-4">
            <section
                id="planner-panel"
                role="tabpanel"
                aria-labelledby={`planner-tab-${tool.id}`}
                className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_32px_-12px_rgba(15,23,42,0.12)]"
            >
                <header className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-[#fff4e0] to-white px-5 py-5 md:px-8">
                    <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#c26a00]">
                            {tool.group} · {String(index + 1).padStart(2, "0")}/{String(PLANNER_TOOLS.length).padStart(2, "0")}
                        </p>
                        <h2 className="font-display mt-1 text-xl font-bold text-slate-900 md:text-2xl">{tool.title}</h2>
                    </div>
                    <p className="max-w-sm text-xs leading-relaxed text-slate-500">{tool.question}</p>
                </header>
                <div className="p-5 md:p-8">
                    <CalcThemeProvider value="planner">
                        {/* key resets a tool's inputs when you come back to it, as on the calculators pages */}
                        <div key={tool.id}>{panelFor(tool.id)}</div>
                    </CalcThemeProvider>
                </div>
            </section>
            {/* The Income Plan prints its own small print; the other tools share this. */}
            {tool.id !== "income" && (
                <p className="px-1 text-xs leading-relaxed text-slate-400">
                    These are illustrations at the return and inflation rates you choose. They are not a forecast or a promise. Actual returns vary from year to year and can be negative. Figures are before exit load and, unless a tool says otherwise, before tax. Returns are compounded monthly at the equivalent of the yearly rate, and a SIP instalment is added at the start of each month. Tax rules change, so confirm the current ones before you decide. Mutual fund investments are subject to market risks, read all scheme related documents carefully.
                </p>
            )}
            </div>
        </div>
    );
}
