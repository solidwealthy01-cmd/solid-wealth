"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useMounted } from "@/hooks/use-mounted";
import { cn } from "@/lib/utils";
import {
    MAX_INCOME_MONTHS,
    maxWithdrawal,
    requiredLump,
    runIncomePlan,
    type IncomePlanInput,
    type IncomePlanResult,
    type WithdrawalEvery,
} from "@/lib/income-plan-engine";

// "Income plan" calculator: invest now (optionally keep adding a SIP), start a
// regular withdrawal later, and see how long the money lasts, how much can be
// withdrawn, or how much has to be invested.

type Mode = "last" | "max" | "need";

interface Values {
    lump: number;
    sip: number;
    sipStep: number;
    deferYears: number;
    deferMonths: number;
    buildReturn: number;
    withdrawal: number;
    every: WithdrawalEvery;
    withdrawalStep: number;
    incomeReturn: number;
    years: number;
    leave: number;
    inflation: number;
}

const DEFAULTS: Values = {
    lump: 5_000_000,
    sip: 0,
    sipStep: 0,
    deferYears: 5,
    deferMonths: 0,
    buildReturn: 12,
    withdrawal: 50_000,
    every: 1,
    withdrawalStep: 6,
    incomeReturn: 8,
    years: 25,
    leave: 0,
    inflation: 6,
};

const MODES: { id: Mode; label: string }[] = [
    { id: "last", label: "How long will it last?" },
    { id: "max", label: "How much can I withdraw?" },
    { id: "need", label: "How much do I need?" },
];

const EVERY_OPTIONS: { value: WithdrawalEvery; label: string; noun: string }[] = [
    { value: 1, label: "Month", noun: "month" },
    { value: 3, label: "Quarter", noun: "quarter" },
    { value: 12, label: "Year", noun: "year" },
];

function inr(value: number): string {
    const sign = value < 0 ? "-" : "";
    const n = Math.abs(Math.round(value));
    if (n >= 1e7) return `${sign}₹${(n / 1e7).toFixed(2)} crore`;
    if (n >= 1e5) return `${sign}₹${(n / 1e5).toFixed(2)} lakh`;
    return `${sign}₹${n.toLocaleString("en-IN")}`;
}

function inrShortAxis(value: number): string {
    if (value >= 1e7) return `₹${(value / 1e7).toFixed(1)}Cr`;
    if (value >= 1e5) return `₹${(value / 1e5).toFixed(1)}L`;
    if (value >= 1e3) return `₹${(value / 1e3).toFixed(0)}K`;
    return `₹${Math.round(value)}`;
}

function duration(months: number): string {
    const years = Math.floor(months / 12);
    const rest = months % 12;
    const parts: string[] = [];
    if (years) parts.push(`${years} ${years === 1 ? "year" : "years"}`);
    if (rest) parts.push(`${rest} ${rest === 1 ? "month" : "months"}`);
    return parts.join(" ") || "0 months";
}

function toInput(v: Values, mode: Mode): IncomePlanInput {
    return {
        lump: mode === "need" ? 0 : v.lump,
        sip: v.sip,
        sipStepPct: v.sipStep,
        deferMonths: v.deferYears * 12 + v.deferMonths,
        buildReturnPct: v.buildReturn,
        incomeReturnPct: v.incomeReturn,
        withdrawal: v.withdrawal,
        every: v.every,
        withdrawalStepPct: v.withdrawalStep,
        horizonMonths: 0,
    };
}

interface Outcome {
    headlineLabel: string;
    headline: string;
    headlineWarn: boolean;
    sub: string;
    run: IncomePlanResult;
    /** Lump sum the chart starts from. */
    startingLump: number;
    deferMonths: number;
    ranOut: boolean;
    tiles: { label: string; value: string }[];
    scenarioTitle: string;
    scenarios: { label: string; value: string; mid?: boolean }[];
}

const SCENARIO_SHIFTS: { label: string; shift: number; mid?: boolean }[] = [
    { label: "Returns 2% lower", shift: -2 },
    { label: "As assumed", shift: 0, mid: true },
    { label: "Returns 2% higher", shift: 2 },
];

function compute(v: Values, mode: Mode): Outcome {
    const base = toInput(v, mode);
    const deferMonths = base.deferMonths;
    const noun = EVERY_OPTIONS.find((o) => o.value === v.every)?.noun ?? "month";
    const real = (amount: number) => amount / Math.pow(1 + v.inflation / 100, deferMonths / 12);
    const horizon = v.years * 12;
    const withdrawalsPerYear = 12 / v.every;

    if (mode === "last") {
        const run = runIncomePlan(base);
        const rate = run.balanceAtStart ? ((v.withdrawal * withdrawalsPerYear) / run.balanceAtStart) * 100 : 0;
        const ranOut = run.emptyAtMonth >= 0;
        const lasts = (shift: number) => {
            const r = runIncomePlan({ ...base, shiftPct: shift });
            return r.emptyAtMonth < 0 ? "60+ years" : duration(r.emptyAtMonth);
        };
        return {
            headlineLabel: "Your money lasts",
            headline: ranOut ? duration(run.emptyAtMonth) : "More than 60 years",
            headlineWarn: ranOut && run.emptyAtMonth < 120,
            sub: ranOut
                ? `of withdrawals, ending ${duration(deferMonths + run.emptyAtMonth)} from today.`
                : `At these rates the balance grows faster than you withdraw. After 60 years it would be ${inr(run.endBalance)}.`,
            run,
            startingLump: v.lump,
            deferMonths,
            ranOut,
            tiles: [
                { label: "Balance when withdrawals start", value: inr(run.balanceAtStart) },
                { label: "Total you put in", value: inr(run.totalInvested) },
                { label: "Total withdrawn", value: inr(run.totalWithdrawn) },
                { label: "First-year withdrawal rate", value: `${rate.toFixed(1)}% of balance` },
                { label: "First withdrawal in today's money", value: `${inr(real(v.withdrawal))} a ${noun}` },
                { label: "Last withdrawal", value: `${inr(run.lastWithdrawal)} a ${noun}` },
            ],
            scenarioTitle: "If returns turn out different, it lasts",
            scenarios: SCENARIO_SHIFTS.map((s) => ({ label: s.label, value: lasts(s.shift), mid: s.mid })),
        };
    }

    if (mode === "max") {
        const amountFor = (shift: number) => maxWithdrawal(base, horizon, v.leave, shift);
        const best = amountFor(0);
        const run = runIncomePlan({ ...base, withdrawal: best, horizonMonths: horizon });
        return {
            headlineLabel: "You could withdraw up to",
            headline: inr(best),
            headlineWarn: false,
            sub: `a ${noun} to start with${v.withdrawalStep ? `, rising ${v.withdrawalStep}% a year,` : ""} for ${v.years} years${v.leave ? `, leaving ${inr(v.leave)}` : ""}.`,
            run,
            startingLump: v.lump,
            deferMonths,
            ranOut: false,
            tiles: [
                { label: "Balance when withdrawals start", value: inr(run.balanceAtStart) },
                { label: "Total withdrawn", value: inr(run.totalWithdrawn) },
                { label: "In today's money", value: `${inr(real(best))} a ${noun}` },
                { label: "First-year withdrawal rate", value: `${(run.balanceAtStart ? ((best * withdrawalsPerYear) / run.balanceAtStart) * 100 : 0).toFixed(1)}% of balance` },
            ],
            scenarioTitle: "If returns turn out different, the amount is",
            scenarios: SCENARIO_SHIFTS.map((s) => ({ label: s.label, value: inr(amountFor(s.shift)), mid: s.mid })),
        };
    }

    const lumpFor = (shift: number) => requiredLump(base, horizon, v.leave, shift);
    const needed = lumpFor(0);
    const run = runIncomePlan({ ...base, lump: needed, horizonMonths: horizon });
    return {
        headlineLabel: "You need to invest today",
        headline: inr(needed),
        headlineWarn: false,
        sub: `${v.sip ? `plus your SIP of ${inr(v.sip)} a month, ` : ""}to withdraw ${inr(v.withdrawal)} a ${noun} for ${v.years} years, starting ${duration(deferMonths)} from now.`,
        run,
        startingLump: needed,
        deferMonths,
        ranOut: false,
        tiles: [
            { label: "Balance when withdrawals start", value: inr(run.balanceAtStart) },
            { label: "Total withdrawn", value: inr(run.totalWithdrawn) },
            { label: "Withdrawn for every ₹1 put in", value: `₹${(run.totalInvested ? run.totalWithdrawn / run.totalInvested : 0).toFixed(2)}` },
            { label: "First withdrawal in today's money", value: `${inr(real(v.withdrawal))} a ${noun}` },
        ],
        scenarioTitle: "If returns turn out different, you need",
        scenarios: SCENARIO_SHIFTS.map((s) => ({ label: s.label, value: inr(lumpFor(s.shift)), mid: s.mid })),
    };
}

// ---------------------------------------------------------------------------
// Inputs

function NumberBox({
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
    const shown = draft ?? (prefix ? value.toLocaleString("en-IN") : String(value));
    return (
        <div className="flex items-center gap-1 rounded-lg border border-orange-100 bg-[#fff9eb] px-3 py-1.5 focus-within:border-[#fe9800]">
            {prefix && <span className="text-sm font-bold text-[#fe9800]">{prefix}</span>}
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
                className={cn(
                    "border-0 bg-transparent p-0 text-right text-sm font-bold text-[#fe9800] outline-none focus:ring-0",
                    narrow ? "w-14" : "w-28",
                )}
            />
            {suffix && <span className="text-sm font-bold text-[#fe9800]">{suffix}</span>}
        </div>
    );
}

function Field({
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
    return (
        <div>
            <div className="mb-2 flex items-start justify-between gap-3">
                <label htmlFor={id} className="text-sm font-semibold text-gray-700">
                    {label}
                    {hint && <small className="block text-xs font-medium text-gray-400">{hint}</small>}
                </label>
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
                className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-gray-200 accent-[#fe9800]"
            />
        </div>
    );
}

function GroupTitle({ children }: { children: ReactNode }) {
    return <div className="border-t border-gray-100 pt-5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#fe9800] first:border-0 first:pt-0">{children}</div>;
}

// ---------------------------------------------------------------------------
// Results

function BalanceChart({ outcome }: { outcome: Outcome }) {
    const mounted = useMounted();
    const data = [
        { year: 0, balance: Math.round(outcome.startingLump) },
        ...outcome.run.rows.map((r) => ({ year: Math.round(r.year * 100) / 100, balance: Math.round(r.balance) })),
    ];
    const deferYears = outcome.deferMonths / 12;
    const lastYear = data[data.length - 1].year;
    return (
        <div className="h-[240px] w-full min-w-0" role="img" aria-label="Balance over time">
            {mounted ? (
                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                    <AreaChart data={data} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
                        <defs>
                            <linearGradient id="incomePlanFill" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#fe9800" stopOpacity={0.35} />
                                <stop offset="95%" stopColor="#fe9800" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="year" type="number" domain={[0, lastYear]} axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#94a3b8" }} tickFormatter={(y: number) => (y === 0 ? "Today" : `Yr ${Math.round(y * 10) / 10}`)} dy={8} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#94a3b8" }} tickFormatter={inrShortAxis} />
                        <Tooltip
                            formatter={(value) => [inr(Number(value)), "Balance"]}
                            labelFormatter={(y) => (Number(y) === 0 ? "Today" : `Year ${y}`)}
                            contentStyle={{ borderRadius: 12, border: "1px solid #f1f5f9", fontSize: 12 }}
                        />
                        {deferYears > 0 && deferYears < lastYear && (
                            <ReferenceLine x={deferYears} stroke="#b7791f" strokeDasharray="4 4" label={{ value: "Withdrawals start", position: "insideTopRight", fontSize: 10, fill: "#8a5a12" }} />
                        )}
                        {outcome.ranOut && <ReferenceLine x={lastYear} stroke="#b4432f" strokeWidth={2} />}
                        <Area type="monotone" dataKey="balance" stroke="#fe9800" strokeWidth={3} fill="url(#incomePlanFill)" />
                    </AreaChart>
                </ResponsiveContainer>
            ) : (
                <div className="h-full w-full animate-pulse rounded-xl bg-gray-50/60" />
            )}
        </div>
    );
}

function ResultsPanel({ outcome }: { outcome: Outcome }) {
    return (
        <div className="flex min-w-0 flex-col gap-6" aria-live="polite">
            <div>
                <p className="text-sm font-semibold text-gray-500">{outcome.headlineLabel}</p>
                <p className={cn("text-4xl font-black leading-tight tabular-nums sm:text-5xl", outcome.headlineWarn ? "text-red-600" : "text-[#fe9800]")}>{outcome.headline}</p>
                <p className="mt-1 text-sm text-gray-500">{outcome.sub}</p>
            </div>

            <BalanceChart outcome={outcome} />
            {outcome.ranOut && (
                <p className="-mt-3 flex items-center gap-2 text-xs text-gray-500">
                    <span className="inline-block h-3 w-0.5 bg-[#b4432f]" /> Red line: the month the money runs out
                </p>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {outcome.tiles.map((tile) => (
                    <div key={tile.label} className="rounded-xl bg-gray-50/70 px-4 py-3">
                        <span className="block text-xs text-gray-500">{tile.label}</span>
                        <b className="mt-0.5 block text-base font-bold tabular-nums text-[#1a2332]">{tile.value}</b>
                    </div>
                ))}
            </div>

            <div>
                <p className="mb-2 text-sm font-semibold text-gray-500">{outcome.scenarioTitle}</p>
                <div className="grid grid-cols-3 gap-2">
                    {outcome.scenarios.map((s) => (
                        <div key={s.label} className={cn("min-w-0 rounded-xl border px-2 py-2.5 text-center", s.mid ? "border-[#fe9800] bg-[#fff9eb]" : "border-gray-100")}>
                            <span className="block text-[11px] text-gray-500">{s.label}</span>
                            <b className="block break-words text-sm tabular-nums text-[#1a2332]">{s.value}</b>
                        </div>
                    ))}
                </div>
            </div>

            <details className="border-t border-gray-100 pt-3">
                <summary className="cursor-pointer text-sm font-bold text-[#fe9800]">Year-by-year table</summary>
                <div className="mt-3 max-h-[280px] overflow-auto rounded-xl border border-gray-100">
                    <table className="w-full border-collapse text-xs tabular-nums">
                        <thead>
                            <tr className="sticky top-0 bg-gray-50 text-gray-500">
                                <th className="px-3 py-2 text-left font-bold">Year</th>
                                <th className="px-3 py-2 text-right font-bold">Invested</th>
                                <th className="px-3 py-2 text-right font-bold">Withdrawn</th>
                                <th className="px-3 py-2 text-right font-bold">Balance at end</th>
                            </tr>
                        </thead>
                        <tbody>
                            {outcome.run.rows.map((row) => (
                                <tr key={row.year} className={cn("border-t border-gray-100", row.phase === "income" && "bg-amber-50/50")}>
                                    <td className="px-3 py-1.5 text-left">{Math.round(row.year * 100) / 100}</td>
                                    <td className="whitespace-nowrap px-3 py-1.5 text-right">{row.invested ? inr(row.invested) : "–"}</td>
                                    <td className="whitespace-nowrap px-3 py-1.5 text-right">{row.withdrawn ? inr(row.withdrawn) : "–"}</td>
                                    <td className="whitespace-nowrap px-3 py-1.5 text-right">{inr(row.balance)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </details>
        </div>
    );
}

// ---------------------------------------------------------------------------

export function IncomePlanCalculator({ picker }: { picker?: ReactNode }) {
    const [mode, setMode] = useState<Mode>("last");
    const [values, setValues] = useState<Values>(DEFAULTS);
    const set = <K extends keyof Values>(key: K) => (next: Values[K]) => setValues((prev) => ({ ...prev, [key]: next }));

    const outcome = useMemo(() => compute(values, mode), [values, mode]);

    return (
        <div className="flex w-full flex-col gap-6">
            <div className="grid gap-6 rounded-[24px] border border-gray-100 bg-white p-5 shadow-sm md:p-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-10">
                <div className="flex min-w-0 flex-col gap-5">
                    <p className="text-sm leading-relaxed text-gray-500">
                        Invest now, optionally keep adding, and start a regular withdrawal later. See how long the money lasts, even if returns change once withdrawals begin.
                    </p>

                    <div className="flex flex-wrap gap-1.5 rounded-xl bg-gray-100/80 p-1.5">
                        {MODES.map((m) => (
                            <button
                                key={m.id}
                                type="button"
                                aria-pressed={mode === m.id}
                                onClick={() => setMode(m.id)}
                                className={cn("flex-1 rounded-lg px-3 py-2 text-xs font-bold transition-all sm:text-sm", mode === m.id ? "bg-white text-[#fe9800] shadow" : "text-gray-500 hover:text-gray-700")}
                            >
                                {m.label}
                            </button>
                        ))}
                    </div>

                    <GroupTitle>Build-up phase</GroupTitle>
                    {mode !== "need" && <Field id="ip-lump" label="Invest now" hint="Lump sum today" value={values.lump} onChange={set("lump")} min={0} max={100_000_000} step={50_000} prefix="₹" />}
                    <Field id="ip-sip" label="Monthly SIP until withdrawals start" hint="Optional" value={values.sip} onChange={set("sip")} min={0} max={500_000} step={1_000} prefix="₹" />
                    <Field id="ip-sipstep" label="Increase SIP every year" value={values.sipStep} onChange={set("sipStep")} min={0} max={25} step={1} suffix="%" />
                    <div>
                        <div className="mb-2 flex items-start justify-between gap-3">
                            <label htmlFor="ip-defer" className="text-sm font-semibold text-gray-700">
                                Start withdrawals after
                                <small className="block text-xs font-medium text-gray-400">Years and months from today</small>
                            </label>
                            <div className="flex gap-2">
                                <NumberBox id="ip-defer" label="Years until withdrawals start" value={values.deferYears} onChange={set("deferYears")} min={0} max={40} suffix="yr" narrow />
                                <NumberBox label="Months until withdrawals start" value={values.deferMonths} onChange={set("deferMonths")} min={0} max={11} suffix="mo" narrow />
                            </div>
                        </div>
                        <input type="range" aria-label="Years until withdrawals start slider" min={0} max={40} step={1} value={values.deferYears} onChange={(e) => set("deferYears")(Number(e.target.value))} className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-gray-200 accent-[#fe9800]" />
                    </div>
                    <Field id="ip-racc" label="Return before withdrawals start" hint="A year, while you build up" value={values.buildReturn} onChange={set("buildReturn")} min={1} max={15} step={0.5} suffix="%" />

                    <GroupTitle>Income phase</GroupTitle>
                    {mode !== "max" && <Field id="ip-wd" label="Withdrawal amount" hint="Per period, at the start" value={values.withdrawal} onChange={set("withdrawal")} min={1_000} max={2_000_000} step={1_000} prefix="₹" />}
                    <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-semibold text-gray-700">Withdraw every</span>
                        <div className="flex gap-1 rounded-lg bg-gray-100/80 p-1">
                            {EVERY_OPTIONS.map((o) => (
                                <button key={o.value} type="button" aria-pressed={values.every === o.value} onClick={() => set("every")(o.value)} className={cn("rounded-md px-3 py-1.5 text-xs font-bold transition-all", values.every === o.value ? "bg-white text-[#fe9800] shadow" : "text-gray-500 hover:text-gray-700")}>
                                    {o.label}
                                </button>
                            ))}
                        </div>
                    </div>
                    <Field id="ip-wdstep" label="Increase withdrawal every year" hint="To keep pace with rising prices" value={values.withdrawalStep} onChange={set("withdrawalStep")} min={0} max={15} step={0.5} suffix="%" />
                    <Field id="ip-rwd" label="Return during withdrawals" hint="Often lower, if you move to steadier funds" value={values.incomeReturn} onChange={set("incomeReturn")} min={1} max={15} step={0.5} suffix="%" />
                    {mode !== "last" && <Field id="ip-years" label="Money should last" hint="Years of withdrawals" value={values.years} onChange={set("years")} min={1} max={50} step={1} suffix="yrs" />}
                    {mode !== "last" && <Field id="ip-leave" label="Leave behind at the end" hint="Amount still left after the last withdrawal" value={values.leave} onChange={set("leave")} min={0} max={100_000_000} step={100_000} prefix="₹" />}
                    <Field id="ip-inf" label="Inflation a year" hint="Used to show amounts in today's money" value={values.inflation} onChange={set("inflation")} min={0} max={10} step={0.5} suffix="%" />
                </div>

                <ResultsPanel outcome={outcome} />
            </div>

            <p className="text-xs leading-relaxed text-gray-500">
                These are illustrations at the return and inflation rates you choose. They are not a forecast or a promise. Actual returns vary from year to year and can be negative. Figures are before exit load and tax. Returns are compounded monthly at the equivalent of the yearly rate; a withdrawal is taken at the start of its period and a SIP instalment is added at the start of each month. The longest period modelled is {MAX_INCOME_MONTHS / 12} years. Mutual fund investments are subject to market risks, read all scheme related documents carefully.
            </p>

            {picker}
        </div>
    );
}
