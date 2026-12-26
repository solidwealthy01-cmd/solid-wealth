"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useMounted } from "@/hooks/use-mounted";
import { cn } from "@/lib/utils";
import { Field, GroupTitle, Headline, Lead, NumberBox, ScenarioStrip, Segmented, Tiles, YearTable, duration, inr, inrAxis, useCalcStyles } from "@/components/calculators/calc-ui";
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
// Results

function BalanceChart({ outcome }: { outcome: Outcome }) {
    const mounted = useMounted();
    const t = useCalcStyles();
    const data = [
        { year: 0, balance: Math.round(outcome.startingLump) },
        ...outcome.run.rows.map((r) => ({ year: Math.round(r.year * 100) / 100, balance: Math.round(r.balance) })),
    ];
    const deferYears = outcome.deferMonths / 12;
    const lastYear = data[data.length - 1].year;
    return (
        <div className="h-[240px] w-full min-w-0" role="img" aria-label="Balance over time">
            {mounted ? (
                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0} initialDimension={{ width: 520, height: 240 }}>
                    <AreaChart data={data} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
                        <defs>
                            <linearGradient id="incomePlanFill" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor={t.chart.primary} stopOpacity={t.chart.fillTop} />
                                <stop offset="95%" stopColor={t.chart.primary} stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={t.chart.grid} />
                        <XAxis dataKey="year" type="number" domain={[0, lastYear]} axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: t.chart.tick }} tickFormatter={(y: number) => (y === 0 ? "Today" : `Yr ${Math.round(y * 10) / 10}`)} dy={8} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: t.chart.tick }} tickFormatter={inrAxis} />
                        <Tooltip
                            formatter={(value) => [inr(Number(value)), "Balance"]}
                            labelFormatter={(y) => (Number(y) === 0 ? "Today" : `Year ${y}`)}
                            contentStyle={t.chart.tooltip}
                            labelStyle={{ color: t.chart.tick }}
                        />
                        {deferYears > 0 && deferYears < lastYear && (
                            <ReferenceLine x={deferYears} stroke={t.chart.markLine} strokeDasharray="4 4" label={{ value: "Withdrawals start", position: "insideTopRight", fontSize: 10, fill: t.chart.markText }} />
                        )}
                        {outcome.ranOut && <ReferenceLine x={lastYear} stroke={t.chart.warnLine} strokeWidth={2} />}
                        <Area type="monotone" dataKey="balance" stroke={t.chart.primary} strokeWidth={3} fill="url(#incomePlanFill)" />
                    </AreaChart>
                </ResponsiveContainer>
            ) : (
                <div className={t.skeleton} />
            )}
        </div>
    );
}

function ResultsPanel({ outcome }: { outcome: Outcome }) {
    const t = useCalcStyles();
    return (
        <div className={t.resultsCol} aria-live="polite">
            <Headline label={outcome.headlineLabel} value={outcome.headline} sub={outcome.sub} warn={outcome.headlineWarn} />

            <BalanceChart outcome={outcome} />
            {outcome.ranOut && (
                <p className={cn("-mt-3 flex items-center gap-2", t.note)}>
                    <span className="inline-block h-3 w-0.5" style={{ background: t.chart.warnLine }} /> Red line: the month the money runs out
                </p>
            )}

            <Tiles tiles={outcome.tiles} />
            <ScenarioStrip title={outcome.scenarioTitle} items={outcome.scenarios} />
            <YearTable
                rows={outcome.run.rows}
                yearLabel={(row) => String(Math.round(row.year * 100) / 100)}
                marked={(row) => row.phase === "income"}
                columns={[
                    { label: "Invested", cell: (row) => (row.invested ? inr(row.invested) : "–") },
                    { label: "Withdrawn", cell: (row) => (row.withdrawn ? inr(row.withdrawn) : "–") },
                    { label: "Balance at end", cell: (row) => inr(row.balance) },
                ]}
            />
        </div>
    );
}

// ---------------------------------------------------------------------------

export function IncomePlanCalculator({ picker }: { picker?: ReactNode }) {
    const [mode, setMode] = useState<Mode>("last");
    const [values, setValues] = useState<Values>(DEFAULTS);
    const set = <K extends keyof Values>(key: K) => (next: Values[K]) => setValues((prev) => ({ ...prev, [key]: next }));

    const outcome = useMemo(() => compute(values, mode), [values, mode]);
    const t = useCalcStyles();

    return (
        <div className="flex w-full flex-col gap-6">
            <div className={t.card}>
                <div className={t.inputsCol}>
                    <Lead>
                        Invest now, optionally keep adding, and start a regular withdrawal later. See how long the money lasts, even if returns change once withdrawals begin.
                    </Lead>

                    <div className={t.modeWrap}>
                        {MODES.map((m) => (
                            <button
                                key={m.id}
                                type="button"
                                aria-pressed={mode === m.id}
                                onClick={() => setMode(m.id)}
                                className={cn("flex-1 rounded-lg px-3 py-2 text-xs font-bold transition-all sm:text-sm", mode === m.id ? t.segOn : t.segOff)}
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
                            <label htmlFor="ip-defer" className={t.label}>
                                Start withdrawals after
                                <small className={t.hint}>Years and months from today</small>
                            </label>
                            <div className="flex gap-2">
                                <NumberBox id="ip-defer" label="Years until withdrawals start" value={values.deferYears} onChange={set("deferYears")} min={0} max={40} suffix="yr" narrow />
                                <NumberBox label="Months until withdrawals start" value={values.deferMonths} onChange={set("deferMonths")} min={0} max={11} suffix="mo" narrow />
                            </div>
                        </div>
                        <input type="range" aria-label="Years until withdrawals start slider" min={0} max={40} step={1} value={values.deferYears} onChange={(e) => set("deferYears")(Number(e.target.value))} className={t.range} />
                    </div>
                    <Field id="ip-racc" label="Return before withdrawals start" hint="A year, while you build up" value={values.buildReturn} onChange={set("buildReturn")} min={1} max={15} step={0.5} suffix="%" />

                    <GroupTitle>Income phase</GroupTitle>
                    {mode !== "max" && <Field id="ip-wd" label="Withdrawal amount" hint="Per period, at the start" value={values.withdrawal} onChange={set("withdrawal")} min={1_000} max={2_000_000} step={1_000} prefix="₹" />}
                    <Segmented label="Withdraw every" options={EVERY_OPTIONS} value={values.every} onChange={set("every")} />
                    <Field id="ip-wdstep" label="Increase withdrawal every year" hint="To keep pace with rising prices" value={values.withdrawalStep} onChange={set("withdrawalStep")} min={0} max={15} step={0.5} suffix="%" />
                    <Field id="ip-rwd" label="Return during withdrawals" hint="Often lower, if you move to steadier funds" value={values.incomeReturn} onChange={set("incomeReturn")} min={1} max={15} step={0.5} suffix="%" />
                    {mode !== "last" && <Field id="ip-years" label="Money should last" hint="Years of withdrawals" value={values.years} onChange={set("years")} min={1} max={50} step={1} suffix="yrs" />}
                    {mode !== "last" && <Field id="ip-leave" label="Leave behind at the end" hint="Amount still left after the last withdrawal" value={values.leave} onChange={set("leave")} min={0} max={100_000_000} step={100_000} prefix="₹" />}
                    <Field id="ip-inf" label="Inflation a year" hint="Used to show amounts in today's money" value={values.inflation} onChange={set("inflation")} min={0} max={10} step={0.5} suffix="%" />
                </div>

                <ResultsPanel outcome={outcome} />
            </div>

            <p className={t.disclaimer}>
                These are illustrations at the return and inflation rates you choose. They are not a forecast or a promise. Actual returns vary from year to year and can be negative. Figures are before exit load and tax. Returns are compounded monthly at the equivalent of the yearly rate; a withdrawal is taken at the start of its period and a SIP instalment is added at the start of each month. The longest period modelled is {MAX_INCOME_MONTHS / 12} years. Mutual fund investments are subject to market risks, read all scheme related documents carefully.
            </p>

            {picker}
        </div>
    );
}
