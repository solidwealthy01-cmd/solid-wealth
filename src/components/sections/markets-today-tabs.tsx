"use client";

// Tab switcher for the homepage "Markets today" section. The panels are
// rendered on the server and passed in, so this only shows one at a time.

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface MarketsTab {
    id: string;
    label: string;
    count?: number;
    live?: boolean;
    panel: ReactNode;
}

export function MarketsTodayTabs({ tabs }: { tabs: MarketsTab[] }) {
    const [active, setActive] = useState(tabs[0]?.id);
    const refs = useRef<Record<string, HTMLButtonElement | null>>({});
    const index = Math.max(0, tabs.findIndex((t) => t.id === active));

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        let next = index;
        if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
        else if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = tabs.length - 1;
        else return;
        event.preventDefault();
        setActive(tabs[next].id);
        refs.current[tabs[next].id]?.focus();
    };

    return (
        <div>
            <div role="tablist" aria-label="Markets today" onKeyDown={onKeyDown} className="no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:justify-center sm:px-0">
                {tabs.map((t) => {
                    const on = t.id === tabs[index].id;
                    return (
                        <button
                            key={t.id}
                            ref={(el) => {
                                refs.current[t.id] = el;
                            }}
                            id={`markets-tab-${t.id}`}
                            role="tab"
                            type="button"
                            aria-selected={on}
                            aria-controls={`markets-panel-${t.id}`}
                            tabIndex={on ? 0 : -1}
                            onClick={() => setActive(t.id)}
                            className={cn(
                                "inline-flex shrink-0 items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-bold transition-all",
                                on ? "border-[#fe9800] bg-[#fe9800] text-white shadow-md shadow-orange-500/20" : "border-gray-200 bg-white text-gray-700 hover:border-[#fe9800]/60 hover:text-[#fe9800]",
                            )}
                        >
                            {t.live && <span className={cn("size-2 rounded-full", on ? "bg-white" : "animate-pulse bg-emerald-500")} />}
                            {t.label}
                            {t.count !== undefined && <span className={cn("rounded-full px-1.5 text-xs", on ? "bg-white/25" : "bg-gray-100 text-gray-500")}>{t.count}</span>}
                        </button>
                    );
                })}
            </div>
            {tabs.map((t) => (
                <div key={t.id} id={`markets-panel-${t.id}`} role="tabpanel" aria-labelledby={`markets-tab-${t.id}`} hidden={t.id !== tabs[index].id}>
                    {t.panel}
                </div>
            ))}
        </div>
    );
}
