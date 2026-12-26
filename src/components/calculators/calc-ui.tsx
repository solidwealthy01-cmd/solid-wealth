"use client";

// Building blocks shared by the Income Plan calculator and the investor
// toolkit, so every calculator's inputs and result cards behave the same.
//
// Two looks: "light" (the calculators pages) and "planner" (the /income-plan
// page: cool white and slate with monospace figures). Wrap a tree in
// <CalcThemeProvider value="planner"> to switch; the logic is identical.

import { createContext, useContext, useState, type CSSProperties, type ReactNode } from "react";
import { Area, AreaChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useMounted } from "@/hooks/use-mounted";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Theme

export type CalcTheme = "light" | "planner";

const ThemeContext = createContext<CalcTheme>("light");
export const CalcThemeProvider = ThemeContext.Provider;

const STYLES = {
    light: {
        lead: "text-sm leading-relaxed text-gray-500",
        note: "text-xs leading-relaxed text-gray-400",
        label: "text-sm font-semibold text-gray-700",
        hint: "block text-xs font-medium text-gray-400",
        numberBox: "flex items-center gap-1 rounded-lg border border-orange-100 bg-[#fff9eb] px-3 py-1.5 focus-within:border-[#fe9800]",
        numberText: "text-sm font-bold text-[#fe9800]",
        range: "h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-gray-200 accent-[#fe9800]",
        groupTitle: "border-t border-gray-100 pt-5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#fe9800] first:border-0 first:pt-0",
        segWrap: "flex gap-1 rounded-lg bg-gray-100/80 p-1",
        segOn: "bg-white text-[#fe9800] shadow",
        segOff: "text-gray-500 hover:text-gray-700",
        modeWrap: "flex flex-wrap gap-1.5 rounded-xl bg-gray-100/80 p-1.5",
        headLabel: "text-sm font-semibold text-gray-500",
        headValue: "text-4xl font-black leading-tight tabular-nums sm:text-5xl text-[#fe9800]",
        headWarn: "text-4xl font-black leading-tight tabular-nums sm:text-5xl text-red-600",
        headSub: "mt-1 text-sm text-gray-500",
        tile: "rounded-xl bg-gray-50/70 px-4 py-3",
        tileLabel: "block text-xs text-gray-500",
        tileValue: "mt-0.5 block text-base font-bold tabular-nums text-[#1a2332]",
        tileNote: "mt-0.5 block text-[11px] text-gray-400",
        scenTitle: "mb-2 text-sm font-semibold text-gray-500",
        scen: "min-w-0 rounded-xl border px-2 py-2.5 text-center border-gray-100",
        scenMid: "min-w-0 rounded-xl border px-2 py-2.5 text-center border-[#fe9800] bg-[#fff9eb]",
        scenLabel: "block text-[11px] text-gray-500",
        scenValue: "block break-words text-sm tabular-nums text-[#1a2332]",
        insight: "rounded-xl border border-orange-100 bg-[#fff9eb] px-4 py-3 text-sm leading-relaxed text-gray-700",
        details: "border-t border-gray-100 pt-3",
        summary: "cursor-pointer text-sm font-bold text-[#fe9800]",
        tableWrap: "mt-3 max-h-[280px] overflow-auto rounded-xl border border-gray-100",
        thead: "sticky top-0 bg-gray-50 text-gray-500",
        row: "border-t border-gray-100",
        rowMarked: "border-t border-gray-100 bg-amber-50/50",
        legend: "mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-gray-600",
        skeleton: "h-full w-full animate-pulse rounded-xl bg-gray-50/60",
        card: "grid gap-6 rounded-[24px] border border-gray-100 bg-white p-5 shadow-sm md:p-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-10",
        inputsCol: "flex min-w-0 flex-col gap-5",
        resultsCol: "flex min-w-0 flex-col gap-6",
        disclaimer: "text-xs leading-relaxed text-gray-500",
        chart: { grid: "#f1f5f9", tick: "#94a3b8", tooltip: { borderRadius: 12, border: "1px solid #f1f5f9", fontSize: 12 } as CSSProperties, warnLine: "#b4432f", markLine: "#b7791f", markText: "#8a5a12", primary: "#fe9800", fillTop: 0.35, remap: {} as Record<string, string> },
    },
    planner: {
        lead: "text-sm leading-relaxed text-slate-500",
        note: "text-xs leading-relaxed text-slate-400",
        label: "text-[13px] font-medium text-slate-700",
        hint: "block text-[11px] font-normal text-slate-400",
        numberBox: "flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 shadow-[0_1px_0_rgba(15,23,42,0.04)] focus-within:border-[#fe9800] focus-within:shadow-[0_0_0_3px_rgba(254,152,0,0.15)]",
        numberText: "font-mono text-sm font-medium text-slate-900",
        range: "calc-range-planner h-1 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-[#fe9800]",
        groupTitle: "flex items-center gap-2 border-t border-slate-100 pt-5 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400 first:border-0 first:pt-0 before:inline-block before:size-1.5 before:rounded-full before:bg-[#fe9800]",
        segWrap: "flex gap-0.5 rounded-md border border-slate-200 bg-slate-50 p-0.5",
        segOn: "bg-slate-900 text-white shadow-sm",
        segOff: "text-slate-500 hover:text-slate-900",
        modeWrap: "grid grid-cols-1 gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 sm:grid-cols-3 lg:grid-cols-1 2xl:grid-cols-3",
        headLabel: "font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400",
        headValue: "mt-1 font-mono text-4xl font-semibold leading-tight tracking-tight tabular-nums text-slate-900 sm:text-[44px]",
        headWarn: "mt-1 font-mono text-4xl font-semibold leading-tight tracking-tight tabular-nums text-red-600 sm:text-[44px]",
        headSub: "mt-2 text-sm text-slate-500",
        tile: "rounded-lg border border-slate-200 bg-slate-50/60 px-4 py-3",
        tileLabel: "block text-[11px] uppercase tracking-wider text-slate-400",
        tileValue: "mt-1 block font-mono text-base font-medium tabular-nums text-slate-900",
        tileNote: "mt-0.5 block text-[11px] text-slate-400",
        scenTitle: "mb-2 font-mono text-[11px] uppercase tracking-[0.18em] text-slate-400",
        scen: "min-w-0 rounded-lg border border-slate-200 bg-white px-2 py-3 text-center",
        scenMid: "min-w-0 rounded-lg border border-[#fe9800] bg-[#fff7eb] px-2 py-3 text-center",
        scenLabel: "block text-[11px] text-slate-500",
        scenValue: "mt-0.5 block break-words font-mono text-sm tabular-nums text-slate-900",
        insight: "rounded-lg border-l-2 border-[#fe9800] bg-[#fff7eb] px-4 py-3 text-sm leading-relaxed text-slate-700",
        details: "border-t border-slate-100 pt-3",
        summary: "cursor-pointer font-mono text-xs uppercase tracking-[0.16em] text-[#c26a00] hover:text-[#fe9800]",
        tableWrap: "mt-3 max-h-[280px] overflow-auto rounded-lg border border-slate-200",
        thead: "sticky top-0 bg-slate-50 text-slate-500",
        row: "border-t border-slate-100 text-slate-700",
        rowMarked: "border-t border-slate-100 bg-[#fff7eb] text-slate-800",
        legend: "mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-slate-500",
        skeleton: "h-full w-full animate-pulse rounded-lg bg-slate-100",
        card: "grid gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-0",
        inputsCol: "flex min-w-0 flex-col gap-5 lg:border-r lg:border-slate-100 lg:pr-8",
        resultsCol: "flex min-w-0 flex-col gap-6 lg:pl-8",
        disclaimer: "text-xs leading-relaxed text-slate-400",
        chart: { grid: "#eef2f7", tick: "#94a3b8", tooltip: { borderRadius: 8, border: "1px solid #e2e8f0", background: "#ffffff", color: "#0f172a", fontSize: 12, boxShadow: "0 8px 24px rgba(15,23,42,0.08)" } as CSSProperties, warnLine: "#dc2626", markLine: "#94a3b8", markText: "#64748b", primary: "#fe9800", fillTop: 0.28, remap: {} as Record<string, string> },
    },
};

export type CalcStyles = (typeof STYLES)["light"];

export function useCalcStyles(): CalcStyles {
    return STYLES[useContext(ThemeContext)];
}

// ---------------------------------------------------------------------------
// Formatting

export function inr(value: number): string {
    if (!Number.isFinite(value)) return "–";
    const sign = value < 0 ? "-" : "";
    const n = Math.abs(Math.round(value));
    if (n >= 1e7) return `${sign}₹${(n / 1e7).toFixed(2)} crore`;
    if (n >= 1e5) return `${sign}₹${(n / 1e5).toFixed(2)} lakh`;
    return `${sign}₹${n.toLocaleString("en-IN")}`;
}

export function inrAxis(value: number): string {
    if (value >= 1e7) return `₹${(value / 1e7).toFixed(1)}Cr`;
    if (value >= 1e5) return `₹${(value / 1e5).toFixed(1)}L`;
    if (value >= 1e3) return `₹${(value / 1e3).toFixed(0)}K`;
    return `₹${Math.round(value)}`;
}

export function duration(months: number): string {
    const years = Math.floor(months / 12);
    const rest = months % 12;
    const parts: string[] = [];
    if (years) parts.push(`${years} ${years === 1 ? "year" : "years"}`);
    if (rest) parts.push(`${rest} ${rest === 1 ? "month" : "months"}`);
    return parts.join(" ") || "0 months";
}

export function pctText(value: number, digits = 1): string {
    return `${value.toFixed(digits)}%`;
}

// ---------------------------------------------------------------------------
// Inputs

export function NumberBox({
    value,
    onChange,
    min,
    max,
    prefix,
    suffix,
    label,
    id,
    narrow,
}: {
    value: number;
    onChange: (next: number) => void;
    min: number;
    max: number;
    prefix?: string;
    suffix?: string;
    label: string;
    id?: string;
    narrow?: boolean;
}) {
    // Keeps what the person is typing as text, so clearing the box to type a new
    // number does not snap to 0 mid-keystroke. The clamped number is committed
    // on every valid keystroke and the text is tidied on blur.
    const [draft, setDraft] = useState<string | null>(null);
    const t = useCalcStyles();
    const shown = draft ?? (prefix ? value.toLocaleString("en-IN") : String(value));
    return (
        <div className={t.numberBox}>
            {prefix && <span className={t.numberText}>{prefix}</span>}
            <input
                id={id}
                aria-label={label}
                inputMode="decimal"
                value={shown}
                onChange={(e) => {
                    setDraft(e.target.value);
                    const parsed = parseFloat(e.target.value.replace(/[^0-9.]/g, ""));
                    onChange(Number.isNaN(parsed) ? min : Math.min(max, Math.max(min, parsed)));
                }}
                onBlur={() => setDraft(null)}
                className={cn("border-0 bg-transparent p-0 text-right outline-none focus:ring-0", t.numberText, narrow ? "w-14" : "w-28")}
            />
            {suffix && <span className={t.numberText}>{suffix}</span>}
        </div>
    );
}

export function Field({
    id,
    label,
    hint,
    value,
    onChange,
    min,
    max,
    step,
    prefix,
    suffix,
}: {
    id: string;
    label: string;
    hint?: string;
    value: number;
    onChange: (next: number) => void;
    min: number;
    max: number;
    step: number;
    prefix?: string;
    suffix?: string;
}) {
    const t = useCalcStyles();
    return (
        <div>
            <div className="mb-2 flex items-start justify-between gap-3">
                <label htmlFor={id} className={t.label}>
                    {label}
                    {hint && <small className={t.hint}>{hint}</small>}
                </label>
                {/* The typed value may exceed the slider's range (typing is allowed up to 10x for rupee amounts). */}
                <NumberBox id={id} label={label} value={value} onChange={onChange} min={min} max={max * (prefix ? 10 : 1)} prefix={prefix} suffix={suffix} narrow={!prefix} />
            </div>
            <input
                type="range"
                aria-label={`${label} slider`}
                min={min}
                max={max}
                step={step}
                value={Math.min(value, max)}
                onChange={(e) => onChange(Number(e.target.value))}
                className={t.range}
            />
        </div>
    );
}

export function GroupTitle({ children }: { children: ReactNode }) {
    return <div className={useCalcStyles().groupTitle}>{children}</div>;
}

/** The short explanation at the top of a tool's inputs. */
export function Lead({ children }: { children: ReactNode }) {
    return <p className={useCalcStyles().lead}>{children}</p>;
}

/** Small print under an input or a result. */
export function Note({ children, className }: { children: ReactNode; className?: string }) {
    return <p className={cn(useCalcStyles().note, className)}>{children}</p>;
}

export function Segmented<T extends string | number>({
    label,
    options,
    value,
    onChange,
}: {
    label: string;
    options: { value: T; label: string }[];
    value: T;
    onChange: (next: T) => void;
}) {
    const t = useCalcStyles();
    return (
        <div className="flex flex-wrap items-center justify-between gap-3">
            <span className={t.label}>{label}</span>
            <div className={t.segWrap} role="group" aria-label={label}>
                {options.map((o) => (
                    <button key={String(o.value)} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)} className={cn("rounded-md px-3 py-1.5 text-xs font-bold transition-all", value === o.value ? t.segOn : t.segOff)}>
                        {o.label}
                    </button>
                ))}
            </div>
        </div>
    );
}

// ---------------------------------------------------------------------------
// Results

export function Headline({ label, value, sub, warn }: { label: string; value: string; sub?: ReactNode; warn?: boolean }) {
    const t = useCalcStyles();
    return (
        <div>
            <p className={t.headLabel}>{label}</p>
            <p className={warn ? t.headWarn : t.headValue}>{value}</p>
            {sub && <p className={t.headSub}>{sub}</p>}
        </div>
    );
}

export function Tiles({ tiles }: { tiles: { label: string; value: string; note?: string }[] }) {
    const t = useCalcStyles();
    return (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {tiles.map((tile) => (
                <div key={tile.label} className={t.tile}>
                    <span className={t.tileLabel}>{tile.label}</span>
                    <b className={t.tileValue}>{tile.value}</b>
                    {tile.note && <span className={t.tileNote}>{tile.note}</span>}
                </div>
            ))}
        </div>
    );
}

export function ScenarioStrip({ title, items }: { title: string; items: { label: string; value: string; mid?: boolean }[] }) {
    const t = useCalcStyles();
    return (
        <div>
            <p className={t.scenTitle}>{title}</p>
            <div className="grid grid-cols-3 gap-2">
                {items.map((s) => (
                    <div key={s.label} className={s.mid ? t.scenMid : t.scen}>
                        <span className={t.scenLabel}>{s.label}</span>
                        <b className={t.scenValue}>{s.value}</b>
                    </div>
                ))}
            </div>
        </div>
    );
}

/** Returns −2%, as assumed, +2% around a base value, for a "what if returns differ" strip. */
export const RETURN_SHIFTS: { label: string; shift: number; mid?: boolean }[] = [
    { label: "Returns 2% lower", shift: -2 },
    { label: "As assumed", shift: 0, mid: true },
    { label: "Returns 2% higher", shift: 2 },
];

export function Insight({ children }: { children: ReactNode }) {
    return <p className={useCalcStyles().insight}>{children}</p>;
}

export interface TableColumn<Row> {
    label: string;
    cell: (row: Row) => string;
}

export function YearTable<Row extends { year: number }>({
    rows,
    columns,
    title = "Year-by-year table",
    marked,
    yearLabel = (row: Row) => String(row.year),
}: {
    rows: Row[];
    columns: TableColumn<Row>[];
    title?: string;
    /** Rows to shade, e.g. the withdrawal years of an income plan. */
    marked?: (row: Row) => boolean;
    yearLabel?: (row: Row) => string;
}) {
    const t = useCalcStyles();
    return (
        <details className={t.details}>
            <summary className={t.summary}>{title}</summary>
            <div className={t.tableWrap}>
                <table className="w-full border-collapse text-xs tabular-nums">
                    <thead>
                        <tr className={t.thead}>
                            <th className="px-3 py-2 text-left font-bold">Year</th>
                            {columns.map((c) => (
                                <th key={c.label} className="px-3 py-2 text-right font-bold">{c.label}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row) => (
                            <tr key={row.year} className={marked?.(row) ? t.rowMarked : t.row}>
                                <td className="px-3 py-1.5 text-left">{yearLabel(row)}</td>
                                {columns.map((c) => (
                                    <td key={c.label} className="whitespace-nowrap px-3 py-1.5 text-right">{c.cell(row)}</td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </details>
    );
}

// ---------------------------------------------------------------------------
// Chart

export interface ChartSeries {
    key: string;
    label: string;
    colour: string;
    dash?: string;
    /** Fill the area under this line (use for one primary series). */
    area?: boolean;
}

/** Yearly lines over time. Each datum is `{ year, [series.key]: value }`; year 0 is "Today". */
export function YearChart({
    data,
    series,
    targetLine,
    height = 240,
    label,
}: {
    data: Record<string, number>[];
    series: ChartSeries[];
    targetLine?: { value: number; label: string };
    height?: number;
    label: string;
}) {
    const mounted = useMounted();
    const t = useCalcStyles();
    // A theme may swap colours that would not read well on its background.
    series = series.map((s) => ({ ...s, colour: t.chart.remap[s.colour] ?? s.colour }));
    const lastYear = data.length ? data[data.length - 1].year : 1;
    const margin = { top: 10, right: 8, left: -12, bottom: 0 };
    const axes = (
        <>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={t.chart.grid} />
            <XAxis dataKey="year" type="number" domain={[0, lastYear]} axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: t.chart.tick }} tickFormatter={(y: number) => (y === 0 ? "Today" : `Yr ${Math.round(y * 10) / 10}`)} dy={8} />
            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: t.chart.tick }} tickFormatter={inrAxis} />
            <Tooltip
                formatter={(value, name) => [inr(Number(value)), String(name)]}
                labelFormatter={(y) => (Number(y) === 0 ? "Today" : `Year ${y}`)}
                contentStyle={t.chart.tooltip}
                labelStyle={{ color: t.chart.tick }}
            />
            {targetLine && <ReferenceLine y={targetLine.value} stroke={t.chart.warnLine} strokeDasharray="5 4" label={{ value: targetLine.label, position: "insideTopLeft", fontSize: 10, fill: t.chart.warnLine }} />}
        </>
    );
    return (
        <div>
            <div style={{ height }} className="w-full min-w-0" role="img" aria-label={label}>
                {mounted ? (
                    <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0} initialDimension={{ width: 520, height: 240 }}>
                        {series.some((s) => s.area) ? (
                            <AreaChart data={data} margin={margin}>
                                <defs>
                                    {series.filter((s) => s.area).map((s) => (
                                        <linearGradient key={s.key} id={`fill-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor={s.colour} stopOpacity={t.chart.fillTop} />
                                            <stop offset="95%" stopColor={s.colour} stopOpacity={0} />
                                        </linearGradient>
                                    ))}
                                </defs>
                                {axes}
                                {series.map((s) => (
                                    <Area key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.colour} strokeWidth={s.area ? 3 : 2} strokeDasharray={s.dash} fill={s.area ? `url(#fill-${s.key})` : "none"} isAnimationActive={false} />
                                ))}
                            </AreaChart>
                        ) : (
                            <LineChart data={data} margin={margin}>
                                {axes}
                                {series.map((s) => (
                                    <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.colour} strokeWidth={2.5} strokeDasharray={s.dash} dot={false} isAnimationActive={false} />
                                ))}
                            </LineChart>
                        )}
                    </ResponsiveContainer>
                ) : (
                    <div className={t.skeleton} />
                )}
            </div>
            <ul className={t.legend}>
                {series.map((s) => (
                    <li key={s.key} className="flex items-center gap-2">
                        <svg width="22" height="8" aria-hidden="true">
                            <line x1="0" y1="4" x2="22" y2="4" stroke={s.colour} strokeWidth="3" strokeDasharray={s.dash} />
                        </svg>
                        <span className="font-semibold">{s.label}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

/** Two-column calculator card: inputs on the left, results on the right. */
export function CalcCard({ inputs, results }: { inputs: ReactNode; results: ReactNode }) {
    const t = useCalcStyles();
    return (
        <div className={useContext(ThemeContext) === "planner" ? t.card : "grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-10"}>
            <div className={t.inputsCol}>{inputs}</div>
            <div className={t.resultsCol} aria-live="polite">{results}</div>
        </div>
    );
}
