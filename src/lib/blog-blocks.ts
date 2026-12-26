// Data blocks that can sit inside a blog post section: stat tiles, live SIF
// charts, calculator illustrations, checklists and so on.
//
// A post stores only a small description of each block (which fund, which
// calculator and with what inputs). The numbers are worked out on the server
// when the page is built, from the live SIF NAV data or the same engines as the
// calculators, so a chart in a post is never a hand-typed figure and live
// charts stay current as the data refreshes.

import { runIncomePlan } from "@/lib/income-plan-engine";
import { compareLines, dayNumber, type RangeId } from "@/lib/sif-compare";
import { getSifDataset, type SeriesPoint, type SifDataset, type SifFund } from "@/lib/sif-data";
import { MARKET_CRASH_PCT, breakEvenFundReturn, compareFundAndFd, compareFundCosts, compareSipAndLump, project, type FundVsFdInput, type MarketPath } from "@/lib/toolkit-engine";

// ---------------------------------------------------------------------------
// What a post stores

export type PostBlock =
    | { type: "stats"; items: { value: string; label: string }[] }
    | { type: "checklist"; title: string; items: string[] }
    | { type: "callout"; title: string; text: string; href: string; cta: string }
    | { type: "table"; title: string; headers: string[]; rows: string[][]; note?: string; highlightRow?: number }
    /** Live: how many SIFs, fund houses and strategies the data covers. */
    | { type: "sif-overview" }
    /** Live: growth of ₹100 for chosen funds and indices. Use "longest:N" in funds for the N funds with the longest record. */
    | { type: "sif-growth"; title: string; funds: string[]; indices: string[]; range: RangeId }
    /** Live: how many SIFs follow each strategy. */
    | { type: "sif-strategies"; title: string }
    /** Live: month-by-month returns of one fund. "longest" picks the fund with the longest record. */
    | { type: "sif-monthly"; title: string; fund: string }
    /** Live: every fund in one strategy, ranked by return. */
    | { type: "sif-peers"; title: string; strategy: string }
    /** Live: largest fall, worst day, volatility for one fund. */
    | { type: "sif-risk"; title: string; fund: string }
    | { type: "calc-swp"; title: string; lump: number; deferYears: number; buildReturn: number; incomeReturn: number; withdrawal: number; stepPct: number }
    /** Chart plus a table of three market paths; tableOnly leaves the chart out. */
    | { type: "calc-sip-vs-lump"; title: string; monthly: number; years: number; returnPct: number; tableOnly?: boolean }
    | ({ type: "calc-fund-vs-fd"; title: string } & FundVsFdInput)
    | { type: "calc-fund-costs"; title: string; sip: number; years: number; grossReturn: number; costA: number; costB: number };

// ---------------------------------------------------------------------------
// What the page draws (plain, serialisable data)

export interface ChartSeries {
    key: string;
    label: string;
    colour: string;
    dash?: string;
    area?: boolean;
}

export type ResolvedBlock =
    | { type: "stats"; items: { value: string; label: string }[] }
    | { type: "checklist"; title: string; items: string[] }
    | { type: "callout"; title: string; text: string; href: string; cta: string }
    | { type: "table"; title: string; headers: string[]; rows: string[][]; note?: string; highlightRow?: number }
    | {
          type: "line";
          title: string;
          /** "date": x values are YYYY-MM-DD strings. "year": numbers, 0 = today. */
          x: "date" | "year";
          y: "index" | "inr";
          data: Record<string, string | number | null>[];
          series: ChartSeries[];
          legend?: Record<string, string>;
          targetLine?: { value: number; label: string };
          note?: string;
      }
    | { type: "bars"; title: string; items: { label: string; value: number }[]; note?: string }
    | { type: "donut"; title: string; centre: string; centreLabel: string; segments: { label: string; value: number; colour: string }[]; note?: string }
    | { type: "risk"; title: string; items: { value: string; label: string }[]; note?: string }
    | { type: "unavailable"; title: string; text: string };

// ---------------------------------------------------------------------------
// Formatting (server side, so the text is in the page HTML)

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function fmtDate(date: string): string {
    const [y, m, d] = date.split("-").map(Number);
    return `${d} ${MONTHS[m - 1]} ${y}`;
}

function pct(value: number | null, digits = 2): string {
    if (value === null || !Number.isFinite(value)) return "–";
    return `${value > 0 ? "+" : ""}${value.toFixed(digits)}%`;
}

function inr(value: number): string {
    const sign = value < 0 ? "-" : "";
    const n = Math.abs(Math.round(value));
    if (n >= 1e7) return `${sign}₹${(n / 1e7).toFixed(2)} crore`;
    if (n >= 1e5) return `${sign}₹${(n / 1e5).toFixed(2)} lakh`;
    return `${sign}₹${n.toLocaleString("en-IN")}`;
}

const FUND_COLOURS = ["#fe9800", "#0b63e5", "#10b981", "#8b5cf6", "#e11d48"];
const INDEX_STYLES = [
    { colour: "#475569", dash: "6 4" },
    { colour: "#94a3b8", dash: "2 4" },
];
const STRATEGY_COLOURS = ["#fe9800", "#0b63e5", "#10b981", "#8b5cf6", "#e11d48", "#0891b2"];

// ---------------------------------------------------------------------------
// SIF helpers

function pickFunds(dataset: SifDataset, wanted: string[]): SifFund[] {
    const byLength = [...dataset.funds].sort((a, b) => b.series.length - a.series.length);
    const out: SifFund[] = [];
    for (const want of wanted) {
        const longest = /^longest(?::(\d+))?$/.exec(want);
        if (longest) {
            for (const f of byLength.slice(0, Number(longest[1] ?? 1))) if (!out.includes(f)) out.push(f);
            continue;
        }
        const fund = dataset.funds.find((f) => f.code === want);
        if (fund && !out.includes(fund)) out.push(fund);
    }
    return out;
}

/** Point-to-point return over the last `days`, or null when the fund is younger than that. */
function returnOver(series: SeriesPoint[], days: number): number | null {
    const end = series[series.length - 1];
    const startDay = dayNumber(end[0]) - days;
    if (dayNumber(series[0][0]) > startDay) return null;
    let start = series[0];
    for (const point of series) {
        if (dayNumber(point[0]) <= startDay) start = point;
        else break;
    }
    return (end[1] / start[1] - 1) * 100;
}

function monthlyReturns(series: SeriesPoint[]): { label: string; value: number }[] {
    // Last NAV of each calendar month; the first month is measured from the launch NAV.
    const monthEnds = new Map<string, number>();
    for (const [date, nav] of series) monthEnds.set(date.slice(0, 7), nav);
    const out: { label: string; value: number }[] = [];
    let previous = series[0][1];
    for (const [month, nav] of monthEnds) {
        const [y, m] = month.split("-").map(Number);
        out.push({ label: `${MONTHS[m - 1]} ${String(y).slice(2)}`, value: (nav / previous - 1) * 100 });
        previous = nav;
    }
    return out;
}

const SIF_SOURCE = "NAV data: Regular Plan, Growth option, from the public investingtfd/sif-tracker dataset (AMFI-sourced NAVs, NSE index levels).";

function resolveSif(block: PostBlock, dataset: SifDataset | null): ResolvedBlock {
    const title = "title" in block ? block.title : "SIF data";
    if (!dataset) return { type: "unavailable", title, text: "Live SIF data could not be loaded right now. Try again in a few minutes." };
    const asOf = `Data to ${fmtDate(dataset.asOf)}.`;

    switch (block.type) {
        case "sif-overview": {
            const amcs = new Set(dataset.funds.map((f) => f.amc)).size;
            const strategies = new Set(dataset.funds.map((f) => f.strategy)).size;
            const oldest = dataset.funds.reduce((min, f) => (f.series[0][0] < min ? f.series[0][0] : min), dataset.asOf);
            return {
                type: "stats",
                items: [
                    { value: String(dataset.funds.length), label: "SIF schemes with daily NAVs" },
                    { value: String(amcs), label: "SIF brands and fund houses" },
                    { value: String(strategies), label: `strategies in use · first NAV ${fmtDate(oldest)}` },
                ],
            };
        }
        case "sif-growth": {
            const funds = pickFunds(dataset, block.funds);
            const indices = dataset.indices.filter((i) => block.indices.includes(i.id));
            const lines = [
                ...funds.map((f) => ({ id: f.code, label: f.name, kind: "fund" as const, series: f.series })),
                ...indices.map((i) => ({ id: i.id, label: i.name, kind: "index" as const, series: i.series })),
            ];
            const comparison = compareLines(lines, block.range, true);
            if (!comparison) return { type: "unavailable", title, text: "Not enough data for this chart yet." };
            const series: ChartSeries[] = [
                ...funds.map((f, i) => ({ key: f.code, label: f.name, colour: FUND_COLOURS[i % FUND_COLOURS.length], area: i === 0 })),
                ...indices.map((idx, i) => ({ key: idx.id, label: idx.name, colour: INDEX_STYLES[i % INDEX_STYLES.length].colour, dash: INDEX_STYLES[i % INDEX_STYLES.length].dash })),
            ].filter((s) => comparison.stats[s.key]);
            const data = comparison.dates.map((date, row) => {
                const point: Record<string, string | number | null> = { x: date };
                for (const s of series) {
                    const v = comparison.rebased[s.key][row];
                    point[s.key] = v === null ? null : Math.round(v * 100) / 100;
                }
                return point;
            });
            const legend: Record<string, string> = {};
            for (const s of series) legend[s.key] = pct(comparison.stats[s.key].returnPct);
            return {
                type: "line",
                title,
                x: "date",
                y: "index",
                data,
                series,
                legend,
                note: `Every line starts at 100 on ${fmtDate(comparison.start)}, the day the youngest fund shown launched, so the periods match. ${asOf} Indices are price indices, not total return. ${SIF_SOURCE}`,
            };
        }
        case "sif-strategies": {
            const counts = new Map<string, number>();
            for (const f of dataset.funds) counts.set(f.strategy, (counts.get(f.strategy) ?? 0) + 1);
            const segments = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([label, value], i) => ({ label, value, colour: STRATEGY_COLOURS[i % STRATEGY_COLOURS.length] }));
            return { type: "donut", title, centre: String(dataset.funds.length), centreLabel: "SIFs", segments, note: `Count of SIF schemes with published NAVs, by strategy. ${asOf}` };
        }
        case "sif-monthly": {
            const fund = pickFunds(dataset, [block.fund])[0];
            if (!fund) return { type: "unavailable", title, text: "This fund is no longer in the data." };
            return { type: "bars", title: `${title}: ${fund.name}`, items: monthlyReturns(fund.series), note: `Month-end NAV to month-end NAV; the first month runs from launch. The latest month may be part-way through. ${asOf}` };
        }
        case "sif-peers": {
            const peers = dataset.funds.filter((f) => f.strategy === block.strategy);
            if (!peers.length) return { type: "unavailable", title, text: "No funds in this strategy yet." };
            const rows = peers
                .map((f) => ({ f, m1: returnOver(f.series, 30), m3: returnOver(f.series, 91), si: (f.series[f.series.length - 1][1] / f.series[0][1] - 1) * 100 }))
                .sort((a, b) => (b.m3 ?? -Infinity) - (a.m3 ?? -Infinity) || b.si - a.si);
            return {
                type: "table",
                title,
                headers: ["Fund", "Launched", "1M", "3M", "Since launch"],
                rows: rows.map((r) => [r.f.name, fmtDate(r.f.series[0][0]), pct(r.m1), pct(r.m3), pct(r.si)]),
                note: `Ranked by 3-month return; "–" means the fund is younger than the period. Since-launch returns cover different lengths of time, so do not compare them directly. ${asOf}`,
            };
        }
        case "sif-risk": {
            const fund = pickFunds(dataset, [block.fund])[0];
            if (!fund) return { type: "unavailable", title, text: "This fund is no longer in the data." };
            const c = compareLines([{ id: fund.code, label: fund.name, kind: "fund", series: fund.series }], "SI", true);
            const s = c?.stats[fund.code];
            if (!s) return { type: "unavailable", title, text: "Not enough data yet." };
            return {
                type: "risk",
                title: `${title}: ${fund.name}`,
                items: [
                    { value: pct(s.maxDrawdownPct), label: "largest fall from a peak" },
                    { value: pct(s.worstDayPct), label: "worst day" },
                    { value: s.volatilityPct === null ? "–" : `${s.volatilityPct.toFixed(1)}%`, label: "volatility, annualised" },
                    { value: s.positiveDaysPct === null ? "–" : `${s.positiveDaysPct.toFixed(0)}%`, label: "of days up" },
                ],
                note: `Since launch on ${fmtDate(s.inceptionDate)}. Past swings are a guide to how bumpy a fund has been, not a promise about the future. ${asOf}`,
            };
        }
        default:
            return { type: "unavailable", title, text: "Unknown block." };
    }
}

// ---------------------------------------------------------------------------
// Calculator illustrations

function resolveCalc(block: PostBlock): ResolvedBlock | ResolvedBlock[] {
    switch (block.type) {
        case "calc-swp": {
            const run = (shift: number) =>
                runIncomePlan({
                    lump: block.lump,
                    sip: 0,
                    sipStepPct: 0,
                    deferMonths: block.deferYears * 12,
                    buildReturnPct: block.buildReturn,
                    incomeReturnPct: block.incomeReturn,
                    withdrawal: block.withdrawal,
                    every: 1,
                    withdrawalStepPct: block.stepPct,
                    horizonMonths: 0,
                    shiftPct: shift,
                });
            const main = run(0);
            const lasts = (r: ReturnType<typeof run>) => (r.emptyAtMonth < 0 ? "60+ years" : `${Math.floor(r.emptyAtMonth / 12)} yrs ${r.emptyAtMonth % 12} mo`);
            return [
                {
                    type: "line",
                    title: block.title,
                    x: "year",
                    y: "inr",
                    data: [{ x: 0, balance: block.lump }, ...main.rows.map((r) => ({ x: Math.round(r.year * 100) / 100, balance: Math.round(r.balance) }))],
                    series: [{ key: "balance", label: "Balance", colour: "#fe9800", area: true }],
                    note: `${inr(block.lump)} invested, withdrawals of ${inr(block.withdrawal)} a month start after ${block.deferYears} years and rise ${block.stepPct}% a year. Returns: ${block.buildReturn}% a year before withdrawals, ${block.incomeReturn}% during. An illustration, not a forecast.`,
                },
                {
                    type: "stats",
                    items: [
                        { value: lasts(main), label: "the money lasts, as assumed" },
                        { value: lasts(run(-2)), label: "if returns are 2% lower" },
                        { value: lasts(run(2)), label: "if returns are 2% higher" },
                    ],
                },
            ];
        }
        case "calc-sip-vs-lump": {
            const steady = compareSipAndLump(block.monthly, block.years, block.returnPct, "steady");
            const paths: { id: MarketPath; label: string }[] = [
                { id: "steady", label: "Steady every year" },
                { id: "crashFirst", label: `${MARKET_CRASH_PCT}% fall in year 1` },
                { id: "crashLast", label: `${MARKET_CRASH_PCT}% fall in the last year` },
            ];
            const rows = paths.map((p) => {
                const c = compareSipAndLump(block.monthly, block.years, block.returnPct, p.id);
                const diff = c.sipFinal - c.lumpFinal;
                return [p.label, inr(c.sipFinal), inr(c.lumpFinal), diff >= 0 ? `SIP by ${inr(diff)}` : `Lump sum by ${inr(-diff)}`];
            });
            const table: ResolvedBlock = {
                type: "table",
                title: block.tableOnly ? block.title : `Same ${block.returnPct}% average return, different order`,
                headers: ["Market path", "SIP ends at", "Lump sum ends at", "Ahead"],
                rows,
                note: `${inr(steady.totalInvested)} either way. Each path has the same overall return of ${block.returnPct}% a year over ${block.years} years; only the year the fall comes in changes. An illustration, not a forecast.`,
            };
            if (block.tableOnly) return table;
            return [
                {
                    type: "line",
                    title: block.title,
                    x: "year",
                    y: "inr",
                    data: [{ x: 0, sip: 0, lump: Math.round(steady.totalInvested) }, ...steady.rows.map((r) => ({ x: r.year, sip: Math.round(r.sip), lump: Math.round(r.lump) }))],
                    series: [
                        { key: "lump", label: "Lump sum on day one", colour: "#0b63e5" },
                        { key: "sip", label: `SIP of ${inr(block.monthly)} a month`, colour: "#fe9800", area: true },
                    ],
                    note: `${inr(steady.totalInvested)} either way, ${block.returnPct}% a year every year. An illustration, not a forecast.`,
                },
                table,
            ];
        }
        case "calc-fund-vs-fd": {
            const r = compareFundAndFd(block);
            const breakEven = breakEvenFundReturn(block);
            return [
                {
                    type: "line",
                    title: block.title,
                    x: "year",
                    y: "inr",
                    data: [{ x: 0, fund: block.amount, fd: block.amount }, ...r.rows.map((row) => ({ x: row.year, fund: Math.round(row.fundAfterTax), fd: Math.round(row.fdAfterTax) }))],
                    series: [
                        { key: "fund", label: `Fund at ${block.fundReturnPct}%, if sold that year (after tax)`, colour: "#fe9800", area: true },
                        { key: "fd", label: `FD at ${block.fdRatePct}% (after tax each year)`, colour: "#0b63e5" },
                    ],
                    note: `${inr(block.amount)} for ${block.years} years, ${block.slabPct}% slab, ${block.ltcgPct}% tax on long-term equity gains above ${inr(block.ltcgExemption)}, ${block.cessPct}% cess. Tax rules change; check the current ones.`,
                },
                {
                    type: "stats",
                    items: [
                        { value: `${r.fundAfterTaxCagr.toFixed(2)}%`, label: "fund, a year after tax" },
                        { value: `${r.fdAfterTaxCagr.toFixed(2)}%`, label: "FD, a year after tax" },
                        { value: breakEven > 0 ? `${breakEven.toFixed(1)}%` : "–", label: "fund return needed to match the FD" },
                    ],
                },
            ];
        }
        case "calc-fund-costs": {
            const c = compareFundCosts({ lump: 0, sip: block.sip, sipStepPct: 0, years: block.years }, { grossReturnPct: block.grossReturn, expensePct: block.costA }, { grossReturnPct: block.grossReturn, expensePct: block.costB });
            const noCost = project({ lump: 0, sip: block.sip, sipStepPct: 0, years: block.years, returnPct: block.grossReturn }).finalValue;
            return [
                {
                    type: "line",
                    title: block.title,
                    x: "year",
                    y: "inr",
                    data: [{ x: 0, a: 0, b: 0 }, ...c.rows.map((r) => ({ x: r.year, a: Math.round(r.a), b: Math.round(r.b) }))],
                    series: [
                        { key: "a", label: `Expense ratio ${block.costA}%`, colour: "#fe9800", area: true },
                        { key: "b", label: `Expense ratio ${block.costB}%`, colour: "#0b63e5" },
                    ],
                    note: `${inr(block.sip)} a month for ${block.years} years, ${block.grossReturn}% a year before costs in both funds. An illustration, not a forecast.`,
                },
                {
                    type: "stats",
                    items: [
                        { value: inr(c.aFinal - c.bFinal), label: `more in the ${block.costA}% fund` },
                        { value: inr(c.bCostPaid), label: `taken by a ${block.costB}% cost` },
                        { value: `${((c.bCostPaid / noCost) * 100).toFixed(0)}%`, label: "of what the money could have grown to" },
                    ],
                },
            ];
        }
        default:
            return { type: "unavailable", title: "", text: "Unknown block." };
    }
}

// ---------------------------------------------------------------------------

function needsSifData(blocks: PostBlock[]): boolean {
    return blocks.some((b) => b.type.startsWith("sif-"));
}

/** Works out every block in a post, section by section. */
export async function resolvePostBlocks(sections: { blocks?: PostBlock[] }[]): Promise<ResolvedBlock[][]> {
    const all = sections.flatMap((s) => s.blocks ?? []);
    if (!all.length) return sections.map(() => []);
    const dataset = needsSifData(all) ? await getSifDataset() : null;
    return sections.map((section) =>
        (section.blocks ?? []).flatMap((block): ResolvedBlock[] => {
            if (block.type.startsWith("sif-")) return [resolveSif(block, dataset)];
            if (block.type.startsWith("calc-")) {
                const r = resolveCalc(block);
                return Array.isArray(r) ? r : [r];
            }
            // stats, checklist, callout and table are stored ready to draw.
            return [block as ResolvedBlock];
        }),
    );
}
