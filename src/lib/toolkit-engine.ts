// Maths behind the homepage investor toolkit: projections, goal planning and the
// side-by-side comparisons. Pure functions, no React.
//
// Conventions match the Income Plan calculator (lib/income-plan-engine.ts): a
// yearly return is compounded monthly at its equivalent rate, and a SIP
// instalment is added at the start of each month. Figures are before exit load
// and, unless a function says otherwise, before tax.

import { largestWhere, monthlyRate, runIncomePlan, type YearRow } from "@/lib/income-plan-engine";

// ---------------------------------------------------------------------------
// Projection (SIP / lump sum)

export interface ProjectionInput {
    lump: number;
    sip: number;
    sipStepPct: number;
    years: number;
    returnPct: number;
    shiftPct?: number;
}

export interface ProjectionRow {
    year: number;
    /** Everything put in up to the end of this year. */
    invested: number;
    balance: number;
}

export interface Projection {
    rows: ProjectionRow[];
    finalValue: number;
    invested: number;
    gain: number;
}

export function project(input: ProjectionInput): Projection {
    const result = runIncomePlan({
        lump: input.lump,
        sip: input.sip,
        sipStepPct: input.sipStepPct,
        deferMonths: Math.round(input.years * 12),
        buildReturnPct: input.returnPct,
        incomeReturnPct: 0,
        withdrawal: 0,
        every: 1,
        withdrawalStepPct: 0,
        horizonMonths: 0,
        shiftPct: input.shiftPct,
    });
    let invested = input.lump;
    const rows = result.rows.map((row: YearRow) => {
        invested += row.invested;
        return { year: row.year, invested, balance: row.balance };
    });
    return { rows, finalValue: result.balanceAtStart, invested: result.totalInvested, gain: result.balanceAtStart - result.totalInvested };
}

/** A future amount expressed in today's money. */
export function inTodaysMoney(amount: number, years: number, inflationPct: number): number {
    return amount / Math.pow(1 + inflationPct / 100, years);
}

/** Years for money to double at a yearly return. */
export function yearsToDouble(returnPct: number): number {
    return Math.log(2) / Math.log(1 + returnPct / 100);
}

// ---------------------------------------------------------------------------
// Goal planning

export interface GoalInput {
    goalToday: number;
    goalInflationPct: number;
    years: number;
    saved: number;
    sipStepPct: number;
    returnPct: number;
}

export interface GoalPlan {
    /** What the goal will cost when it falls due. */
    targetCost: number;
    /** What the existing savings grow to on their own. */
    savingsGrow: number;
    gap: number;
    /** First monthly SIP, rising by sipStepPct a year. */
    startingSip: number;
    /** The level monthly SIP that would do the same job with no yearly rise. */
    flatSip: number;
    /** One extra lump sum today that would close the gap instead of a SIP. */
    lumpToday: number;
}

export function requiredSip(target: number, base: Omit<ProjectionInput, "sip">): number {
    const largestShort = largestWhere((sip) => project({ ...base, sip }).finalValue < target, 1e9);
    return Math.ceil(largestShort);
}

export function planGoal(input: GoalInput, shiftPct = 0): GoalPlan {
    const targetCost = input.goalToday * Math.pow(1 + input.goalInflationPct / 100, input.years);
    const base = { lump: input.saved, years: input.years, returnPct: input.returnPct, shiftPct };
    const savingsGrow = project({ ...base, sip: 0, sipStepPct: 0 }).finalValue;
    const gap = Math.max(0, targetCost - savingsGrow);
    return {
        targetCost,
        savingsGrow,
        gap,
        startingSip: gap > 0 ? requiredSip(targetCost, { ...base, sipStepPct: input.sipStepPct }) : 0,
        flatSip: gap > 0 ? requiredSip(targetCost, { ...base, sipStepPct: 0 }) : 0,
        lumpToday: gap / Math.pow(1 + (input.returnPct + shiftPct) / 100, input.years),
    };
}

// ---------------------------------------------------------------------------
// SIP versus lump sum

export type MarketPath = "steady" | "crashFirst" | "crashLast";

export const MARKET_CRASH_PCT = 25;

/**
 * Yearly returns for a market path whose overall compound return equals
 * `returnPct`, so the paths differ only in *when* the gains arrive. Needs at
 * least 2 years to place a bad year and still balance out to the same total.
 */
export function marketPathReturns(path: MarketPath, years: number, returnPct: number): number[] {
    if (path === "steady" || years < 2) return Array.from({ length: years }, () => returnPct);
    const crash = -MARKET_CRASH_PCT;
    const total = Math.pow(1 + returnPct / 100, years);
    const other = (Math.pow(total / (1 + crash / 100), 1 / (years - 1)) - 1) * 100;
    return Array.from({ length: years }, (_, i) => {
        const bad = path === "crashFirst" ? i === 0 : i === years - 1;
        return bad ? crash : other;
    });
}

export interface PathRow {
    year: number;
    invested: number;
    sip: number;
    lump: number;
}

export interface SipVsLump {
    rows: PathRow[];
    totalInvested: number;
    sipFinal: number;
    lumpFinal: number;
    /** One-off amount today that would match the SIP's final value on a steady return. */
    lumpToMatchSip: number;
}

export function compareSipAndLump(monthly: number, years: number, returnPct: number, path: MarketPath): SipVsLump {
    const yearly = marketPathReturns(path, years, returnPct);
    const total = monthly * 12 * years;
    let sip = 0;
    let lump = total;
    const rows: PathRow[] = [];
    for (let y = 0; y < years; y++) {
        const rate = monthlyRate(yearly[y]);
        for (let m = 0; m < 12; m++) {
            sip += monthly;
            sip *= 1 + rate;
            lump *= 1 + rate;
        }
        rows.push({ year: y + 1, invested: monthly * 12 * (y + 1), sip, lump });
    }
    const steadySip = project({ lump: 0, sip: monthly, sipStepPct: 0, years, returnPct }).finalValue;
    return { rows, totalInvested: total, sipFinal: sip, lumpFinal: lump, lumpToMatchSip: steadySip / Math.pow(1 + returnPct / 100, years) };
}

// ---------------------------------------------------------------------------
// Mutual fund versus fixed deposit, after tax

export interface FundVsFdInput {
    amount: number;
    years: number;
    fundReturnPct: number;
    fdRatePct: number;
    /** Income-tax slab rate on FD interest, in percent. */
    slabPct: number;
    /** Tax on equity long-term gains above the exemption, in percent. */
    ltcgPct: number;
    /** Long-term gains exempt from tax in the year of sale. */
    ltcgExemption: number;
    cessPct: number;
    inflationPct: number;
}

export interface FundVsFdRow {
    year: number;
    fundPreTax: number;
    /** What you would keep if you sold at the end of this year. */
    fundAfterTax: number;
    fdAfterTax: number;
}

export interface FundVsFd {
    rows: FundVsFdRow[];
    fundAfterTax: number;
    fdAfterTax: number;
    fundTax: number;
    fdTax: number;
    fundAfterTaxCagr: number;
    fdAfterTaxCagr: number;
    fundReal: number;
    fdReal: number;
    /** Real (after-inflation, after-tax) yearly return. */
    fundRealCagr: number;
    fdRealCagr: number;
}

function cagrPct(start: number, end: number, years: number): number {
    return start > 0 && years > 0 ? (Math.pow(end / start, 1 / years) - 1) * 100 : 0;
}

export function compareFundAndFd(input: FundVsFdInput): FundVsFd {
    const cess = 1 + input.cessPct / 100;
    const fdKeep = 1 - (input.slabPct / 100) * cess;
    const ltcg = (input.ltcgPct / 100) * cess;

    const afterFundTax = (value: number) => {
        const taxable = Math.max(0, value - input.amount - input.ltcgExemption);
        return value - taxable * ltcg;
    };

    const rows: FundVsFdRow[] = [];
    let fund = input.amount;
    let fd = input.amount;
    let fdTax = 0;
    for (let y = 1; y <= input.years; y++) {
        fund *= 1 + input.fundReturnPct / 100;
        // FD interest is taxed every year as it accrues, so only the post-tax part compounds.
        const interest = fd * (input.fdRatePct / 100);
        fdTax += interest * (input.slabPct / 100) * cess;
        fd += interest * fdKeep;
        rows.push({ year: y, fundPreTax: fund, fundAfterTax: afterFundTax(fund), fdAfterTax: fd });
    }
    const last = rows[rows.length - 1];
    const fundAfterTax = last.fundAfterTax;
    const fdAfterTax = last.fdAfterTax;
    const fundReal = inTodaysMoney(fundAfterTax, input.years, input.inflationPct);
    const fdReal = inTodaysMoney(fdAfterTax, input.years, input.inflationPct);
    return {
        rows,
        fundAfterTax,
        fdAfterTax,
        fundTax: last.fundPreTax - fundAfterTax,
        fdTax,
        fundAfterTaxCagr: cagrPct(input.amount, fundAfterTax, input.years),
        fdAfterTaxCagr: cagrPct(input.amount, fdAfterTax, input.years),
        fundReal,
        fdReal,
        fundRealCagr: cagrPct(input.amount, fundReal, input.years),
        fdRealCagr: cagrPct(input.amount, fdReal, input.years),
    };
}

/** The fund return at which the fund and the FD end level after tax; 0 when no return up to 50% gets there. */
export function breakEvenFundReturn(input: FundVsFdInput): number {
    const fdTarget = compareFundAndFd(input).fdAfterTax;
    const below = largestWhere((r) => compareFundAndFd({ ...input, fundReturnPct: r }).fundAfterTax < fdTarget, 50);
    return below >= 49.99 ? 0 : below;
}

// ---------------------------------------------------------------------------
// Two funds, costs included

export interface FundSpec {
    /** Yearly return before the fund's costs, in percent. */
    grossReturnPct: number;
    /** Yearly expense ratio, in percent. */
    expensePct: number;
}

export interface CostComparison {
    rows: { year: number; a: number; b: number }[];
    aFinal: number;
    bFinal: number;
    aInvested: number;
    /** What the costs took out of the final value, against the same fund with no costs. */
    aCostPaid: number;
    bCostPaid: number;
}

export function compareFundCosts(plan: { lump: number; sip: number; sipStepPct: number; years: number }, a: FundSpec, b: FundSpec): CostComparison {
    const run = (spec: FundSpec, net: boolean) =>
        project({ ...plan, returnPct: spec.grossReturnPct - (net ? spec.expensePct : 0) });
    const ra = run(a, true);
    const rb = run(b, true);
    return {
        rows: ra.rows.map((row, i) => ({ year: row.year, a: row.balance, b: rb.rows[i].balance })),
        aFinal: ra.finalValue,
        bFinal: rb.finalValue,
        aInvested: ra.invested,
        aCostPaid: run(a, false).finalValue - ra.finalValue,
        bCostPaid: run(b, false).finalValue - rb.finalValue,
    };
}
