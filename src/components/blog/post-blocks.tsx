"use client";

// Draws the data blocks in a blog post. The numbers arrive already worked out
// on the server (see src/lib/blog-blocks.ts); this file only draws them.

import Link from "next/link";
import { ArrowRight, CheckCircle2, CircleAlert } from "lucide-react";
import { Area, Bar, BarChart, CartesianGrid, Cell, ComposedChart, Line, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ResolvedBlock } from "@/lib/blog-blocks";
import { inr, inrAxis } from "@/components/calculators/calc-ui";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const UP = "#10b981";
const DOWN = "#e11d48";

function shortDate(date: string): string {
    const [y, m] = date.split("-").map(Number);
    return `${MONTHS[m - 1]} ${String(y).slice(2)}`;
}

function longDate(date: string): string {
    const [y, m, d] = date.split("-").map(Number);
    return `${d} ${MONTHS[m - 1]} ${y}`;
}

function signedPct(value: number): string {
    return `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;
}

function Figure({ title, note, dark, children }: { title: string; note?: string; dark?: boolean; children: React.ReactNode }) {
    return (
        <figure className={`my-8 overflow-hidden rounded-2xl border ${dark ? "border-[#1e293b] bg-[#0f172a] text-white" : "border-gray-200 bg-white"} shadow-xs`}>
            <div className={`px-5 pt-5 sm:px-6 ${dark ? "" : ""}`}>
                <h3 className={`font-display text-base font-extrabold sm:text-lg ${dark ? "text-white" : "text-[#1a2332]"}`}>{title}</h3>
            </div>
            <div className="px-3 pb-4 pt-3 sm:px-5">{children}</div>
            {note && <figcaption className={`border-t px-5 py-3 text-[11px] leading-relaxed sm:px-6 ${dark ? "border-white/10 text-slate-400" : "border-gray-100 bg-[#FAFCFF] text-gray-500"}`}>{note}</figcaption>}
        </figure>
    );
}

function StatTiles({ items }: { items: { value: string; label: string }[] }) {
    return (
        <div className={`my-8 grid gap-3 ${items.length >= 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
            {items.map((item) => (
                <div key={item.label} className="rounded-2xl border border-gray-200 border-t-4 border-t-[#fe9800] bg-white p-5 shadow-2xs">
                    <p className="font-display text-2xl font-black tracking-tight text-[#1a2332] sm:text-3xl">{item.value}</p>
                    <p className="mt-1 text-xs font-semibold leading-snug text-gray-500">{item.label}</p>
                </div>
            ))}
        </div>
    );
}

function TooltipBox({ title, rows }: { title: string; rows: { colour: string; label: string; value: string; dash?: string }[] }) {
    return (
        <div className="min-w-44 max-w-72 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs shadow-lg">
            <p className="mb-1 font-bold text-[#1a2332]">{title}</p>
            {rows.map((r) => (
                <div key={r.label} className="flex items-center justify-between gap-3 py-0.5">
                    <span className="flex min-w-0 items-center gap-1.5 text-gray-600">
                        <Swatch colour={r.colour} dash={r.dash} />
                        <span className="truncate">{r.label}</span>
                    </span>
                    <span className="font-bold tabular-nums text-[#1a2332]">{r.value}</span>
                </div>
            ))}
        </div>
    );
}

function Swatch({ colour, dash }: { colour: string; dash?: string }) {
    return (
        <svg width="16" height="8" aria-hidden className="shrink-0">
            <line x1="1" y1="4" x2="15" y2="4" stroke={colour} strokeWidth="2.5" strokeDasharray={dash ? "3 2" : undefined} strokeLinecap="round" />
        </svg>
    );
}

function NumbersTable({ headers, rows }: { headers: string[]; rows: string[][] }) {
    return (
        <details className="mx-2 mt-3 text-xs">
            <summary className="cursor-pointer select-none font-bold text-[#e65100] hover:text-[#fe9800]">Show the numbers</summary>
            <div className="mt-2 max-h-72 overflow-auto rounded-lg border border-gray-100">
                <table className="w-full border-collapse text-left">
                    <thead className="sticky top-0 bg-gray-50 text-[10px] uppercase text-gray-500">
                        <tr>{headers.map((h) => <th key={h} className="px-3 py-2 font-bold">{h}</th>)}</tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {rows.map((row, i) => (
                            <tr key={i}>{row.map((cell, j) => <td key={j} className={`px-3 py-1.5 tabular-nums ${j === 0 ? "font-semibold text-gray-700" : "text-gray-600"}`}>{cell}</td>)}</tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </details>
    );
}

type LineBlock = Extract<ResolvedBlock, { type: "line" }>;

function LineFigure({ block }: { block: LineBlock }) {
    const fmtX = (x: string | number) => (block.x === "date" ? shortDate(String(x)) : `Yr ${x}`);
    const fmtY = (v: number) => (block.y === "inr" ? inr(v) : v.toFixed(1));
    const sample = block.data.filter((_, i, all) => all.length <= 14 || i % Math.ceil(all.length / 12) === 0 || i === all.length - 1);
    return (
        <Figure title={block.title} note={block.note}>
            <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1.5 px-2 text-xs">
                {block.series.map((s) => (
                    <li key={s.key} className="flex items-center gap-1.5 text-gray-600">
                        <Swatch colour={s.colour} dash={s.dash} />
                        <span>{s.label}</span>
                        {block.legend?.[s.key] && <span className="font-bold tabular-nums text-[#1a2332]">{block.legend[s.key]}</span>}
                    </li>
                ))}
            </ul>
            <div className="h-64 w-full sm:h-80">
                <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height: 280 }}>
                    <ComposedChart data={block.data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
                        <defs>
                            {block.series.filter((s) => s.area).map((s) => (
                                <linearGradient key={s.key} id={`fill-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor={s.colour} stopOpacity={0.22} />
                                    <stop offset="100%" stopColor={s.colour} stopOpacity={0.02} />
                                </linearGradient>
                            ))}
                        </defs>
                        <CartesianGrid stroke="#eef2f7" vertical={false} />
                        <XAxis dataKey="x" tickFormatter={fmtX} tick={{ fontSize: 11, fill: "#64748b" }} axisLine={{ stroke: "#e2e8f0" }} tickLine={false} minTickGap={28} />
                        <YAxis
                            tickFormatter={(v: number) => (block.y === "inr" ? inrAxis(v) : String(Math.round(v)))}
                            tick={{ fontSize: 11, fill: "#64748b" }}
                            axisLine={false}
                            tickLine={false}
                            width={block.y === "inr" ? 56 : 36}
                            domain={block.y === "index" ? ["auto", "auto"] : [0, "auto"]}
                        />
                        {block.y === "index" && <ReferenceLine y={100} stroke="#94a3b8" strokeDasharray="2 3" />}
                        {block.targetLine && <ReferenceLine y={block.targetLine.value} stroke="#475569" strokeDasharray="5 4" label={{ value: block.targetLine.label, position: "insideTopLeft", fontSize: 11, fill: "#475569" }} />}
                        <Tooltip
                            cursor={{ stroke: "#94a3b8", strokeDasharray: "3 3" }}
                            content={({ active, label, payload }) =>
                                active && payload?.length ? (
                                    <TooltipBox
                                        title={block.x === "date" ? longDate(String(label)) : `Year ${label}`}
                                        rows={block.series
                                            .map((s) => ({ s, v: payload.find((p) => p.dataKey === s.key)?.value }))
                                            .filter((r) => typeof r.v === "number")
                                            .map(({ s, v }) => ({ colour: s.colour, dash: s.dash, label: s.label, value: fmtY(v as number) }))}
                                    />
                                ) : null
                            }
                        />
                        {block.series.map((s) =>
                            s.area ? (
                                <Area key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.colour} strokeWidth={2} fill={`url(#fill-${s.key})`} connectNulls dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }} isAnimationActive={false} />
                            ) : (
                                <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.colour} strokeWidth={2} strokeDasharray={s.dash} connectNulls dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }} isAnimationActive={false} />
                            ),
                        )}
                    </ComposedChart>
                </ResponsiveContainer>
            </div>
            <NumbersTable
                headers={[block.x === "date" ? "Date" : "Year", ...block.series.map((s) => s.label)]}
                rows={sample.map((row) => [block.x === "date" ? longDate(String(row.x)) : String(row.x), ...block.series.map((s) => (typeof row[s.key] === "number" ? fmtY(row[s.key] as number) : "–"))])}
            />
        </Figure>
    );
}

function BarsFigure({ block }: { block: Extract<ResolvedBlock, { type: "bars" }> }) {
    const showLabels = block.items.length <= 14;
    return (
        <Figure title={block.title} note={block.note}>
            <div className="h-60 w-full sm:h-72">
                <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height: 280 }}>
                    <BarChart data={block.items} margin={{ top: 20, right: 8, bottom: 0, left: 0 }}>
                        <CartesianGrid stroke="#eef2f7" vertical={false} />
                        <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={{ stroke: "#e2e8f0" }} tickLine={false} interval="preserveStartEnd" />
                        <YAxis tickFormatter={(v: number) => `${v}%`} tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} width={40} />
                        <ReferenceLine y={0} stroke="#94a3b8" />
                        <Tooltip
                            cursor={{ fill: "#f1f5f9" }}
                            content={({ active, payload }) => {
                                const item = active ? (payload?.[0]?.payload as { label: string; value: number } | undefined) : undefined;
                                return item ? <TooltipBox title={item.label} rows={[{ colour: item.value >= 0 ? UP : DOWN, label: "Return", value: signedPct(item.value) }]} /> : null;
                            }}
                        />
                        <Bar
                            dataKey="value"
                            maxBarSize={36}
                            radius={[3, 3, 3, 3]}
                            isAnimationActive={false}
                            label={showLabels ? { position: "top", fontSize: 10, fill: "#334155", formatter: (v: unknown) => (typeof v === "number" ? `${v > 0 ? "+" : ""}${v.toFixed(1)}` : "") } : false}
                        >
                            {block.items.map((item) => <Cell key={item.label} fill={item.value >= 0 ? UP : DOWN} />)}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
            <p className="px-2 pt-1 text-[11px] text-gray-500">
                <span className="mr-3 inline-flex items-center gap-1"><span className="inline-block size-2 rounded-sm" style={{ background: UP }} />Month up</span>
                <span className="inline-flex items-center gap-1"><span className="inline-block size-2 rounded-sm" style={{ background: DOWN }} />Month down</span>
            </p>
            <NumbersTable headers={["Month", "Return"]} rows={block.items.map((i) => [i.label, signedPct(i.value)])} />
        </Figure>
    );
}

function DonutFigure({ block }: { block: Extract<ResolvedBlock, { type: "donut" }> }) {
    const total = block.segments.reduce((sum, s) => sum + s.value, 0);
    return (
        <Figure title={block.title} note={block.note} dark>
            <div className="grid items-center gap-6 sm:grid-cols-[minmax(0,240px)_1fr]">
                <div className="relative mx-auto h-56 w-56">
                    <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height: 280 }}>
                        <PieChart>
                            <Pie data={block.segments} dataKey="value" nameKey="label" innerRadius="62%" outerRadius="96%" paddingAngle={1.5} stroke="#0f172a" strokeWidth={2} isAnimationActive={false}>
                                {block.segments.map((s) => <Cell key={s.label} fill={s.colour} />)}
                            </Pie>
                            <Tooltip
                                content={({ active, payload }) => {
                                    const s = active ? (payload?.[0]?.payload as { label: string; value: number; colour: string } | undefined) : undefined;
                                    return s ? <TooltipBox title={s.label} rows={[{ colour: s.colour, label: "Funds", value: `${s.value} (${Math.round((s.value / total) * 100)}%)` }]} /> : null;
                                }}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                        <span className="font-display text-3xl font-black">{block.centre}</span>
                        <span className="text-xs text-slate-400">{block.centreLabel}</span>
                    </div>
                </div>
                <ul className="space-y-2">
                    {block.segments.map((s) => (
                        <li key={s.label} className="flex items-center gap-3 text-sm">
                            <span className="inline-block size-3 shrink-0 rounded-sm" style={{ background: s.colour }} />
                            <span className="flex-1 text-slate-200">{s.label}</span>
                            <span className="font-bold tabular-nums">{s.value}</span>
                            <span className="w-10 text-right text-xs tabular-nums text-slate-400">{Math.round((s.value / total) * 100)}%</span>
                        </li>
                    ))}
                </ul>
            </div>
        </Figure>
    );
}

function RiskFigure({ block }: { block: Extract<ResolvedBlock, { type: "risk" }> }) {
    return (
        <Figure title={block.title} note={block.note} dark>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {block.items.map((item) => (
                    <div key={item.label} className="rounded-xl border border-white/10 bg-white/5 p-4">
                        <p className="font-display text-2xl font-black tabular-nums text-[#fe9800]">{item.value}</p>
                        <p className="mt-1 text-xs leading-snug text-slate-300">{item.label}</p>
                    </div>
                ))}
            </div>
        </Figure>
    );
}

function TableFigure({ block }: { block: Extract<ResolvedBlock, { type: "table" }> }) {
    return (
        <Figure title={block.title} note={block.note}>
            <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs sm:text-sm">
                    <thead>
                        <tr className="border-b border-gray-200 text-[11px] font-bold uppercase text-gray-500">
                            {block.headers.map((h, i) => <th key={h} className={`px-3 py-2.5 ${i === 0 ? "" : "text-right"}`}>{h}</th>)}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {block.rows.map((row, r) => {
                            const hi = r === block.highlightRow;
                            return (
                                <tr key={r} className={hi ? "bg-[#0f172a] text-white" : "hover:bg-gray-50/60"}>
                                    {row.map((cell, c) => (
                                        <td key={c} className={`px-3 py-2.5 ${c === 0 ? `font-semibold ${hi ? "text-white" : "text-[#1a2332]"}` : `text-right tabular-nums ${hi ? "text-white" : cell.startsWith("-") ? "text-[#be123c]" : cell.startsWith("+") ? "text-[#047857]" : "text-gray-700"}`}`}>
                                            {cell}
                                        </td>
                                    ))}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </Figure>
    );
}

function Checklist({ block }: { block: Extract<ResolvedBlock, { type: "checklist" }> }) {
    return (
        <div className="my-8">
            <h3 className="font-display mb-3 text-base font-extrabold text-[#1a2332] sm:text-lg">{block.title}</h3>
            <ul className="grid gap-3 sm:grid-cols-2">
                {block.items.map((item) => (
                    <li key={item} className="flex gap-3 rounded-2xl border border-gray-200 bg-[#FAFCFF] p-4 text-sm leading-relaxed text-gray-700">
                        <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#fe9800]" />
                        <span>{item}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

function Callout({ block }: { block: Extract<ResolvedBlock, { type: "callout" }> }) {
    return (
        <div className="my-8 flex flex-col gap-4 rounded-2xl bg-gradient-to-br from-[#fe9800] to-[#e65100] p-6 text-white shadow-md shadow-orange-500/20 sm:flex-row sm:items-center sm:justify-between">
            <div>
                <p className="font-display text-lg font-black">{block.title}</p>
                <p className="mt-1 text-sm text-white/90">{block.text}</p>
            </div>
            <Link href={block.href} className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-white px-5 py-2.5 text-xs font-black uppercase tracking-wider text-[#e65100] hover:bg-orange-50 sm:self-auto">
                {block.cta} <ArrowRight size={14} />
            </Link>
        </div>
    );
}

export function PostBlocks({ blocks }: { blocks: ResolvedBlock[] }) {
    return (
        <>
            {blocks.map((block, i) => {
                switch (block.type) {
                    case "stats":
                        return <StatTiles key={i} items={block.items} />;
                    case "line":
                        return <LineFigure key={i} block={block} />;
                    case "bars":
                        return <BarsFigure key={i} block={block} />;
                    case "donut":
                        return <DonutFigure key={i} block={block} />;
                    case "risk":
                        return <RiskFigure key={i} block={block} />;
                    case "table":
                        return <TableFigure key={i} block={block} />;
                    case "checklist":
                        return <Checklist key={i} block={block} />;
                    case "callout":
                        return <Callout key={i} block={block} />;
                    case "unavailable":
                        return (
                            <div key={i} className="my-8 flex gap-3 rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-5 text-sm text-gray-600">
                                <CircleAlert size={18} className="mt-0.5 shrink-0 text-gray-400" />
                                <div>
                                    {block.title && <p className="font-bold text-gray-700">{block.title}</p>}
                                    <p>{block.text}</p>
                                </div>
                            </div>
                        );
                }
            })}
        </>
    );
}
