// Month-by-month engine behind the Income Plan (SWP) calculator.
//
// One run covers both phases of a plan: a build-up phase, where a lump sum and
// an optional SIP grow, and an income phase, where a fixed amount is withdrawn
// every month, quarter or year. Conventions (stated on the page as well):
//   - the yearly return is converted to its monthly equivalent and compounded monthly;
//   - a SIP instalment is added at the start of each month;
//   - a withdrawal is taken at the start of its period, before that month's growth;
//   - figures are before exit load and tax.

export const MAX_INCOME_MONTHS = 720; // 60 years

export type WithdrawalEvery = 1 | 3 | 12;

export interface IncomePlanInput {
    /** Lump sum invested today. */
    lump: number;
    /** Monthly SIP during the build-up phase. */
    sip: number;
    /** Yearly percentage increase in the SIP. */
    sipStepPct: number;
    /** Months from today until the first withdrawal. */
    deferMonths: number;
    /** Yearly return while building up, in percent. */
    buildReturnPct: number;
    /** Yearly return while withdrawing, in percent. */
    incomeReturnPct: number;
    /** Amount withdrawn per period. */
    withdrawal: number;
    every: WithdrawalEvery;
    /** Yearly percentage increase in the withdrawal. */
    withdrawalStepPct: number;
    /** Months of withdrawals to simulate. 0 means "until the money runs out" (capped at 60 years). */
    horizonMonths: number;
    /** Percentage points added to both returns, to test a better or worse market. */
    shiftPct?: number;
}

export interface YearRow {
    /** Years from today at the end of this row. */
    year: number;
    phase: "build" | "income";
    invested: number;
    withdrawn: number;
    balance: number;
}

export interface IncomePlanResult {
    rows: YearRow[];
    /** Balance on the day withdrawals begin. */
    balanceAtStart: number;
    endBalance: number;
    totalInvested: number;
    totalWithdrawn: number;
    /** Month (counted from the first withdrawal) in which the money ran out, or -1. */
    emptyAtMonth: number;
    /** The withdrawal amount in force at the end of the run. */
    lastWithdrawal: number;
}

export function monthlyRate(yearlyPct: number): number {
    return Math.pow(1 + yearlyPct / 100, 1 / 12) - 1;
}

export function runIncomePlan(input: IncomePlanInput): IncomePlanResult {
    const shift = input.shiftPct ?? 0;
    const buildRate = monthlyRate(input.buildReturnPct + shift);
    const incomeRate = monthlyRate(input.incomeReturnPct + shift);

    let balance = input.lump;
    let totalInvested = input.lump;
    let totalWithdrawn = 0;
    let sip = input.sip;
    let emptyAtMonth = -1;

    const rows: YearRow[] = [];
    let yearInvested = 0;
    let yearWithdrawn = 0;
    const closeRow = (month: number, phase: YearRow["phase"]) => {
        rows.push({ year: month / 12, phase, invested: yearInvested, withdrawn: yearWithdrawn, balance });
        yearInvested = 0;
        yearWithdrawn = 0;
    };

    for (let m = 0; m < input.deferMonths; m++) {
        if (m > 0 && m % 12 === 0) sip *= 1 + input.sipStepPct / 100;
        if (sip > 0) {
            balance += sip;
            totalInvested += sip;
            yearInvested += sip;
        }
        balance *= 1 + buildRate;
        if ((m + 1) % 12 === 0) closeRow(m + 1, "build");
    }
    if (input.deferMonths % 12 !== 0) closeRow(input.deferMonths, "build");

    const balanceAtStart = balance;
    let withdrawal = input.withdrawal;
    const limit = withdrawal > 0
        ? (input.horizonMonths > 0 ? input.horizonMonths : MAX_INCOME_MONTHS)
        : input.horizonMonths;

    let k = 0;
    for (; k < limit; k++) {
        if (k > 0 && k % 12 === 0) withdrawal *= 1 + input.withdrawalStepPct / 100;
        if (k % input.every === 0 && withdrawal > 0) {
            if (balance >= withdrawal) {
                balance -= withdrawal;
                totalWithdrawn += withdrawal;
                yearWithdrawn += withdrawal;
            } else {
                // Last, partial payment: whatever is left.
                totalWithdrawn += balance;
                yearWithdrawn += balance;
                balance = 0;
                emptyAtMonth = k;
                closeRow(input.deferMonths + k + 1, "income");
                break;
            }
        }
        balance *= 1 + incomeRate;
        if ((k + 1) % 12 === 0) closeRow(input.deferMonths + k + 1, "income");
    }
    if (emptyAtMonth === -1 && limit % 12 !== 0) closeRow(input.deferMonths + limit, "income");

    return { rows, balanceAtStart, endBalance: balance, totalInvested, totalWithdrawn, emptyAtMonth, lastWithdrawal: withdrawal };
}

/** True when the plan pays every withdrawal over the horizon and still leaves at least `leave`. */
function survives(result: IncomePlanResult, leave: number): boolean {
    return result.emptyAtMonth === -1 && result.endBalance >= leave;
}

// Bisection on a monotone predicate. `ok(x)` must be true for small x and false
// for large x; returns the largest x found for which it still holds.
export function largestWhere(ok: (x: number) => boolean, hi: number): number {
    let lo = 0;
    for (let i = 0; i < 60; i++) {
        const mid = (lo + hi) / 2;
        if (ok(mid)) lo = mid;
        else hi = mid;
    }
    return lo;
}

/** The biggest per-period withdrawal that lasts `horizonMonths` and leaves `leave` behind. */
export function maxWithdrawal(base: IncomePlanInput, horizonMonths: number, leave: number, shiftPct = 0): number {
    return largestWhere(
        (withdrawal) => survives(runIncomePlan({ ...base, withdrawal, horizonMonths, shiftPct }), leave),
        1e9,
    );
}

/** The smallest lump sum today that funds the withdrawals for `horizonMonths` and leaves `leave` behind. */
export function requiredLump(base: IncomePlanInput, horizonMonths: number, leave: number, shiftPct = 0): number {
    // Search for the largest lump that does NOT work; the answer is just above it.
    const largestFailing = largestWhere(
        (lump) => !survives(runIncomePlan({ ...base, lump, horizonMonths, shiftPct }), leave),
        1e11,
    );
    return Math.ceil(largestFailing);
}
