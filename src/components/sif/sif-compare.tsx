"use client";

import { useEffect, useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Check, Link2, Plus, X } from "lucide-react";
import { useMounted } from "@/hooks/use-mounted";
import { cn } from "@/lib/utils";
import { compareLines, MAX_FUNDS, RANGES, type CompareLine, type LineStats, type RangeId } from "@/lib/sif-compare";
import type { SifDataset } from "@/lib/sif-data";

export interface InitialSelection {
    funds: string[];
    indices: string[];
    range: RangeId;
    align: boolean;
}

const FUND_COLOURS = ["#fe9800", "#0b63e5", "#10b981", "#8b5cf6", "#e11d48"];
const INDEX_STYLES = [
    { colour: "#475569", dash: "6 4" },
    { colour: "#94a3b8", dash: "2 4" },
    { colour: "#a16207", dash: "8 3 2 3" },
    { colour: "#0f766e", dash: "3 3" },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Written out by hand so the server and the browser always agree on the text
// (toLocaleDateString depends on the viewer's locale and would cause a hydration mismatch).
function formatDate(date: string, withYear = true): string {
    const [y, m, d] = date.split("-").map(Number);
    return `${d} ${MONTHS[m - 1]}${withYear ? ` ${y}` : ""}`;
}

function pct(value: number | null, digits = 2, signed = true): string {
    if (value === null || !Number.isFinite(value)) return "–";
    const text = value.toFixed(digits);
    return `${signed && value > 0 ? "+" : ""}${text}%`;
}

function level(value: number): string {
    return value.toLocaleString("en-IN", { maximumFractionDigits: value >= 1000 ? 0 : 4, minimumFractionDigits: value >= 1000 ? 0 : 2 });
}

interface LineMeta {
    id: string;
    label: string;
    sub: string;
    colour: string;
    dash?: string;
    kind: "fund" | "index";
}

interface MetricRow {
    label: string;
    hint?: string;
    value: (s: LineStats) => number | null;
    format: (s: LineStats) => string;
    /** Which direction is "strongest"; omitted rows are never bolded. */
    best?: "max" | "min";
}

const METRICS: MetricRow[] = [
    { label: "Return over the period", value: (s) => s.returnPct, format: (s) => pct(s.returnPct), best: "max" },
    { label: "Annualised return", hint: "Only for periods of 6 months or more", value: (s) => s.annualisedPct, format: (s) => pct(s.annualisedPct), best: "max" },
    { label: "Volatility", hint: "Annualised, from daily moves", value: (s) => s.volatilityPct, format: (s) => pct(s.volatilityPct, 2, false), best: "min" },
    { label: "Largest fall", hint: "Peak to trough in the period", value: (s) => s.maxDrawdownPct, format: (s) => pct(s.maxDrawdownPct, 2, false), best: "max" },
    { label: "Best day", value: (s) => s.bestDayPct, format: (s) => pct(s.bestDayPct), best: "max" },
    { label: "Worst day", value: (s) => s.worstDayPct, format: (s) => pct(s.worstDayPct), best: "max" },
    { label: "Days up", value: (s) => s.positiveDaysPct, format: (s) => pct(s.positiveDaysPct, 0, false), best: "max" },
];

function bestIndex(rows: (number | null)[], direction: "max" | "min"): number {
    let best = -1;
    let count = 0;
    rows.forEach((v, i) => {
        if (v === null || !Number.isFinite(v)) return;
        count++;
        if (best === -1 || (direction === "max" ? v > (rows[best] as number) : v < (rows[best] as number))) best = i;
    });
    // Nothing to "win" against with fewer than two figures, or when they all tie.
    if (count < 2) return -1;
    const bestValue = rows[best] as number;
    return rows.every((v) => v === null || v === bestValue) ? -1 : best;
}

function ChartTooltip({
    active,
    label,
    payload,
    metas,
}: {
    active?: boolean;
    label?: string;
    payload?: Array<{ dataKey?: string | number; value?: number | null }>;
    metas: Record<string, LineMeta>;
}) {
    if (!active || !payload?.length || !label) return null;
    const rows = payload.filter((p) => typeof p.value === "number" && metas[String(p.dataKey)]);
    return (
        <div className="min-w-[220px] max-w-[280px] rounded-xl border border-gray-100 bg-white p-3 text-xs shadow-xl">
            <p className="mb-2 border-b border-gray-100 pb-2 font-bold text-[#1a2332]">{formatDate(label)}</p>
            {rows
                .sort((a, b) => (b.value as number) - (a.value as number))
                .map((row) => {
                    const meta = metas[String(row.dataKey)];
                    const move = (row.value as number) - 100;
                    return (
                        <div key={meta.id} className="mb-1.5 flex items-center justify-between gap-3">
                            <span className="flex min-w-0 items-center gap-1.5 text-gray-600">
                                <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: meta.colour }} />
                                <span className="truncate">{meta.label}</span>
                            </span>
                            <span className="shrink-0 font-bold tabular-nums text-[#1a2332]">
                                {(row.value as number).toFixed(2)} <span className={move >= 0 ? "text-emerald-600" : "text-red-600"}>({move >= 0 ? "+" : ""}{move.toFixed(2)}%)</span>
                            </span>
                        </div>
                    );
                })}
        </div>
    );
}

export function SifCompare({ dataset, initial }: { dataset: SifDataset; initial: InitialSelection }) {
    const mounted = useMounted();
    const [fundIds, setFundIds] = useState<string[]>(initial.funds);
    const [indexIds, setIndexIds] = useState<string[]>(initial.indices);
    const [range, setRange] = useState<RangeId>(initial.range);
    const [align, setAlign] = useState(initial.align);
    const [copied, setCopied] = useState(false);

    const fundsByCode = useMemo(() => new Map(dataset.funds.map((f) => [f.code, f])), [dataset]);
    const grouped = useMemo(() => {
        const byAmc = new Map<string, typeof dataset.funds>();
        for (const fund of dataset.funds) byAmc.set(fund.amc, [...(byAmc.get(fund.amc) ?? []), fund]);
        return [...byAmc.entries()].sort((a, b) => a[0].localeCompare(b[0]));
    }, [dataset]);

    // Keep the address bar in step with the selection so a comparison can be shared.
    useEffect(() => {
        const q = new URLSearchParams();
        if (fundIds.length) q.set("f", fundIds.join(","));
        if (indexIds.length) q.set("i", indexIds.join(","));
        q.set("r", range);
        if (!align) q.set("a", "0");
        window.history.replaceState(null, "", `${window.location.pathname}?${q.toString()}`);
    }, [fundIds, indexIds, range, align]);

    const metas = useMemo(() => {
        const result: Record<string, LineMeta> = {};
        fundIds.forEach((id, slot) => {
            const fund = fundsByCode.get(id);
            if (fund) result[id] = { id, label: fund.name, sub: fund.amc, colour: FUND_COLOURS[slot % FUND_COLOURS.length], kind: "fund" };
        });
        indexIds.forEach((id) => {
            const index = dataset.indices.find((i) => i.id === id);
            if (!index) return;
            const style = INDEX_STYLES[dataset.indices.indexOf(index) % INDEX_STYLES.length];
            result[id] = { id, label: index.name, sub: index.sub, colour: style.colour, dash: style.dash, kind: "index" };
        });
        return result;
    }, [fundIds, indexIds, fundsByCode, dataset.indices]);

    const comparison = useMemo(() => {
        const lines: CompareLine[] = [];
        for (const id of fundIds) {
            const fund = fundsByCode.get(id);
            if (fund) lines.push({ id, label: fund.name, kind: "fund", series: fund.series });
        }
        for (const id of indexIds) {
            const index = dataset.indices.find((i) => i.id === id);
            if (index) lines.push({ id, label: index.name, kind: "index", series: index.series });
        }
        return compareLines(lines, range, align);
    }, [fundIds, indexIds, range, align, fundsByCode, dataset.indices]);

    const chartData = useMemo(() => {
        if (!comparison) return [];
        return comparison.dates.map((date, row) => {
            const point: Record<string, string | number | null> = { date };
            for (const id of Object.keys(comparison.rebased)) point[id] = comparison.rebased[id][row];
            return point;
        });
    }, [comparison]);

    const shownIds = comparison ? [...fundIds, ...indexIds].filter((id) => comparison.stats[id]) : [];

    const leaderText = useMemo(() => {
        if (!comparison) return "";
        const funds = fundIds.filter((id) => comparison.stats[id]);
        if (!funds.length) return "";
        const ranked = [...funds].sort((a, b) => comparison.stats[b].returnPct - comparison.stats[a].returnPct);
        const top = ranked[0];
        let text = `${metas[top].label} led over this period at ${pct(comparison.stats[top].returnPct)}`;
        if (ranked.length > 1) text += `, ahead of ${metas[ranked[1]].label} (${pct(comparison.stats[ranked[1]].returnPct)})`;
        text += ".";
        const benchmark = indexIds.find((id) => comparison.stats[id]);
        if (benchmark) {
            const beat = funds.filter((id) => comparison.stats[id].returnPct > comparison.stats[benchmark].returnPct).length;
            text += ` ${beat} of ${funds.length} selected ${funds.length === 1 ? "fund" : "funds"} beat ${metas[benchmark].label} (${pct(comparison.stats[benchmark].returnPct)}).`;
        }
        return text;
    }, [comparison, fundIds, indexIds, metas]);

    const setSlot = (slot: number, code: string) => setFundIds((prev) => (slot >= prev.length ? [...prev, code] : prev.map((id, i) => (i === slot ? code : id))));
    const removeSlot = (slot: number) => setFundIds((prev) => prev.filter((_, i) => i !== slot));
    const toggleIndex = (id: string) => setIndexIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            /* clipboard blocked: the address bar already holds the link */
        }
    };

    const fundSelect = (slot: number, value: string) => {
        const taken = new Set(fundIds.filter((_, i) => i !== slot));
        return (
            <select
                aria-label={value ? `Fund in slot ${slot + 1}` : "Add a fund to compare"}
                value={value}
                onChange={(e) => e.target.value && setSlot(slot, e.target.value)}
                className="w-full min-w-0 truncate rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-[#1a2332] outline-none focus:border-[#fe9800]"
            >
                {!value && <option value="">Add a fund…</option>}
                {grouped.map(([amc, funds]) => (
                    <optgroup key={amc} label={amc}>
                        {funds.map((fund) => (
                            <option key={fund.code} value={fund.code} disabled={taken.has(fund.code)}>
                                {fund.name}
                            </option>
                        ))}
                    </optgroup>
                ))}
            </select>
        );
    };

    return (
        <div className="flex flex-col gap-6">
            {/* Picker */}
            <section className="rounded-[24px] border border-gray-100 bg-white p-5 shadow-sm md:p-8" aria-label="Choose funds">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-bold text-[#1a2332]">
                        Funds <span className="text-sm font-medium text-gray-400">· up to {MAX_FUNDS}, from {dataset.funds.length} tracked schemes</span>
                    </h2>
                    <button type="button" onClick={copyLink} className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 px-4 py-2 text-xs font-bold text-gray-600 transition-colors hover:border-[#fe9800] hover:text-[#fe9800]">
                        {copied ? <Check size={14} /> : <Link2 size={14} />} {copied ? "Link copied" : "Copy link to this comparison"}
                    </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {fundIds.map((id, slot) => {
                        const fund = fundsByCode.get(id);
                        return (
                            <div key={`${slot}-${id}`} className="flex flex-col gap-2 rounded-xl border border-gray-100 bg-gray-50/60 p-3" style={{ borderLeft: `4px solid ${FUND_COLOURS[slot % FUND_COLOURS.length]}` }}>
                                <div className="flex items-center gap-2">
                                    {fundSelect(slot, id)}
                                    <button type="button" aria-label={`Remove ${fund?.name ?? "fund"}`} onClick={() => removeSlot(slot)} className="shrink-0 rounded-full p-1.5 text-gray-400 transition-colors hover:bg-gray-200 hover:text-gray-700">
                                        <X size={16} />
                                    </button>
                                </div>
                                {fund && (
                                    <p className="text-xs text-gray-500">
                                        {fund.strategy} · launched {formatDate(fund.series[0][0])} · NAV ₹{fund.series[fund.series.length - 1][1].toFixed(4)}
                                    </p>
                                )}
                            </div>
                        );
                    })}
                    {fundIds.length < MAX_FUNDS && (
                        <div className="flex flex-col justify-center gap-2 rounded-xl border border-dashed border-gray-300 p-3">
                            <div className="flex items-center gap-2">
                                <Plus size={16} className="shrink-0 text-gray-400" />
                                {fundSelect(fundIds.length, "")}
                            </div>
                        </div>
                    )}
                </div>

                <h3 className="mb-3 mt-7 text-sm font-bold uppercase tracking-wider text-gray-500">Reference indices</h3>
                <div className="flex flex-wrap gap-2">
                    {dataset.indices.map((index) => {
                        const on = indexIds.includes(index.id);
                        return (
                            <button key={index.id} type="button" aria-pressed={on} onClick={() => toggleIndex(index.id)} className={cn("rounded-full border px-4 py-2 text-xs font-bold transition-all", on ? "border-[#fe9800] bg-[#fff9eb] text-[#fe9800]" : "border-gray-200 text-gray-500 hover:border-gray-300")}>
                                {index.name}
                            </button>
                        );
                    })}
                    {!dataset.indices.length && <p className="text-xs text-gray-400">Index data is unavailable right now.</p>}
                </div>
            </section>

            {/* Chart */}
            <section className="rounded-[24px] border border-gray-100 bg-white p-5 shadow-sm md:p-8" aria-label="Growth of 100">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-bold text-[#1a2332]">Growth of ₹100, indexed</h2>
                    <div className="flex flex-wrap gap-1 rounded-full bg-gray-100/80 p-1" role="group" aria-label="Time range">
                        {RANGES.map((r) => (
                            <button key={r.id} type="button" aria-pressed={range === r.id} onClick={() => setRange(r.id)} className={cn("rounded-full px-3.5 py-1.5 text-xs font-bold transition-all", range === r.id ? "bg-[#fe9800] text-white shadow" : "text-gray-500 hover:text-gray-700")}>
                                {r.label}
                            </button>
                        ))}
                    </div>
                </div>

                {comparison ? (
                    <>
                        <div className="h-[340px] w-full min-w-0" role="img" aria-label={`Growth of 100 rupees from ${formatDate(comparison.start)} to ${formatDate(comparison.end)} for ${shownIds.map((id) => metas[id].label).join(", ")}`}>
                            {mounted ? (
                                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                                    <LineChart data={chartData} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                        <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#94a3b8" }} tickFormatter={(d: string) => formatDate(d, false)} minTickGap={48} dy={8} />
                                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#94a3b8" }} domain={[(min: number) => Math.floor(min - 1), (max: number) => Math.ceil(max + 1)]} tickFormatter={(v: number) => String(v)} width={44} />
                                        <Tooltip content={<ChartTooltip metas={metas} />} />
                                        {shownIds.map((id) => (
                                            <Line key={id} type="monotone" dataKey={id} name={metas[id].label} stroke={metas[id].colour} strokeWidth={metas[id].kind === "fund" ? 2.5 : 1.75} strokeDasharray={metas[id].dash} dot={false} activeDot={{ r: 4 }} connectNulls={false} isAnimationActive={false} />
                                        ))}
                                    </LineChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="h-full w-full animate-pulse rounded-xl bg-gray-50/60" />
                            )}
                        </div>

                        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-gray-600">
                            {shownIds.map((id) => (
                                <li key={id} className="flex items-center gap-2">
                                    <svg width="22" height="8" aria-hidden="true">
                                        <line x1="0" y1="4" x2="22" y2="4" stroke={metas[id].colour} strokeWidth={metas[id].kind === "fund" ? 3 : 2} strokeDasharray={metas[id].dash} />
                                    </svg>
                                    <span className="font-semibold">{metas[id].label}</span>
                                    <span className="font-bold tabular-nums text-[#1a2332]">{pct(comparison.stats[id].returnPct)}</span>
                                </li>
                            ))}
                        </ul>

                        {leaderText && <p className="mt-4 text-sm font-medium text-[#1a2332]">{leaderText}</p>}

                        <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm text-gray-600">
                            <input type="checkbox" checked={align} onChange={(e) => setAlign(e.target.checked)} className="mt-0.5 size-4 accent-[#fe9800]" />
                            <span>
                                <b className="text-[#1a2332]">Start every line on the same day.</b> Funds launched at different times, so a like-for-like comparison begins when the youngest selected fund did. Turn this off to see each fund over its own period.
                            </span>
                        </label>
                        {comparison.excluded.length > 0 && <p className="mt-2 text-xs text-amber-700">Left out because there is no data back to the start date: {comparison.excluded.join(", ")}.</p>}
                        <p className="mt-3 text-xs leading-relaxed text-gray-500">
                            Every line is rebased to 100 at the start of its period, only so a ₹10 NAV fund and a 25,000-point index can share one chart. The underlying NAVs and index levels are unchanged. Period: {formatDate(comparison.start)} to {formatDate(comparison.end)}.
                        </p>
                    </>
                ) : (
                    <p className="rounded-xl bg-gray-50 px-4 py-10 text-center text-sm text-gray-500">Pick at least one fund to see the comparison.</p>
                )}
            </section>

            {/* Table */}
            {comparison && shownIds.length > 0 && (
                <section className="rounded-[24px] border border-gray-100 bg-white p-5 shadow-sm md:p-8" aria-label="Head to head">
                    <h2 className="mb-4 text-lg font-bold text-[#1a2332]">Head to head</h2>
                    <div className="overflow-x-auto rounded-xl border border-gray-100">
                        <table className="w-full min-w-[560px] border-collapse text-sm tabular-nums">
                            <thead>
                                <tr className="bg-gray-50">
                                    <th scope="col" className="sticky left-0 z-10 bg-gray-50 px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-500">Measure</th>
                                    {shownIds.map((id) => (
                                        <th key={id} scope="col" className="min-w-[140px] px-4 py-3 text-right align-bottom">
                                            <span className="flex items-center justify-end gap-1.5 text-xs font-bold text-[#1a2332]">
                                                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: metas[id].colour }} />
                                                {metas[id].label}
                                            </span>
                                            <span className="block text-[11px] font-medium text-gray-400">{metas[id].sub}</span>
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                <tr className="border-t border-gray-100">
                                    <th scope="row" className="sticky left-0 bg-white px-4 py-2.5 text-left font-medium text-gray-500">Period starts</th>
                                    {shownIds.map((id) => (
                                        <td key={id} className="px-4 py-2.5 text-right text-gray-600">{formatDate(comparison.stats[id].start)}</td>
                                    ))}
                                </tr>
                                {METRICS.map((metric) => {
                                    const values = shownIds.map((id) => metric.value(comparison.stats[id]));
                                    const winner = metric.best ? bestIndex(values, metric.best) : -1;
                                    return (
                                        <tr key={metric.label} className="border-t border-gray-100">
                                            <th scope="row" className="sticky left-0 bg-white px-4 py-2.5 text-left font-medium text-gray-500">
                                                {metric.label}
                                                {metric.hint && <small className="block text-[11px] font-normal text-gray-400">{metric.hint}</small>}
                                            </th>
                                            {shownIds.map((id, column) => (
                                                <td key={id} className={cn("px-4 py-2.5 text-right", column === winner ? "font-black text-[#1a2332]" : "text-gray-600")}>
                                                    {metric.format(comparison.stats[id])}
                                                </td>
                                            ))}
                                        </tr>
                                    );
                                })}
                                <tr className="border-t border-gray-100">
                                    <th scope="row" className="sticky left-0 bg-white px-4 py-2.5 text-left font-medium text-gray-500">
                                        Since inception
                                        <small className="block text-[11px] font-normal text-gray-400">Whole history of each fund or index</small>
                                    </th>
                                    {shownIds.map((id) => {
                                        const s = comparison.stats[id];
                                        return (
                                            <td key={id} className="px-4 py-2.5 text-right text-gray-600">
                                                {pct(s.inceptionReturnPct)}
                                                <small className="block text-[11px] text-gray-400">since {formatDate(s.inceptionDate)}</small>
                                            </td>
                                        );
                                    })}
                                </tr>
                                <tr className="border-t border-gray-100">
                                    <th scope="row" className="sticky left-0 bg-white px-4 py-2.5 text-left font-medium text-gray-500">Latest NAV / level</th>
                                    {shownIds.map((id) => (
                                        <td key={id} className="px-4 py-2.5 text-right text-gray-600">{metas[id].kind === "fund" ? `₹${level(comparison.stats[id].endValue)}` : level(comparison.stats[id].endValue)}</td>
                                    ))}
                                </tr>
                            </tbody>
                        </table>
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-gray-500">
                        Bold marks the strongest figure in a row, indices included: the highest return, the lowest volatility and the smallest fall. Returns are point to point on NAV (Regular Plan, Growth option). Annualised figures are left out for periods under 6 months because they exaggerate short runs, so read them together with the since-inception row. Nifty indices shown here are price indices, not the Total Return Index that fund factsheets usually benchmark against, so a TRI would read a little higher.
                    </p>
                </section>
            )}
        </div>
    );
}
