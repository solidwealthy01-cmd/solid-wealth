// Maths behind the SIF compare page. Pure functions: no React, no fetching.
//
// Every line is rebased to 100 at the start of the chosen window so that a ₹10
// NAV, a ₹910 NAV and a 23,000-point index can share one chart. The underlying
// NAVs and index levels are never altered.

import type { SeriesPoint } from "@/lib/sif-data";

/** Most funds the compare page lets you put side by side. */
export const MAX_FUNDS = 5;

export type RangeId = "1M" | "3M" | "6M" | "1Y" | "SI";

export const RANGES: { id: RangeId; label: string; days: number }[] = [
    { id: "1M", label: "1M", days: 30 },
    { id: "3M", label: "3M", days: 91 },
    { id: "6M", label: "6M", days: 182 },
    { id: "1Y", label: "1Y", days: 365 },
    { id: "SI", label: "Since launch", days: Infinity },
];

/** Windows shorter than this do not get an annualised return: it only exaggerates. */
export const MIN_ANNUALISE_DAYS = 180;

export interface CompareLine {
    id: string;
    label: string;
    kind: "fund" | "index";
    series: SeriesPoint[];
}

export interface LineStats {
    /** First day of this line's window (after any alignment). */
    start: string;
    startValue: number;
    endValue: number;
    returnPct: number;
    /** Null when the window is under MIN_ANNUALISE_DAYS. */
    annualisedPct: number | null;
    /** Annualised standard deviation of daily moves, null with too few observations. */
    volatilityPct: number | null;
    /** Largest peak-to-trough fall inside the window, as a negative percentage. */
    maxDrawdownPct: number;
    bestDayPct: number | null;
    worstDayPct: number | null;
    positiveDaysPct: number | null;
    /** Return over the line's whole history; for funds this is the "since inception" figure. */
    inceptionReturnPct: number;
    inceptionDate: string;
    inceptionAnnualisedPct: number | null;
}

export interface Comparison {
    start: string;
    end: string;
    dates: string[];
    /** Rebased values aligned to `dates`; null before a line's own start. */
    rebased: Record<string, (number | null)[]>;
    stats: Record<string, LineStats>;
    /** Lines left out because they have no data back to the window start. */
    excluded: string[];
}

export function dayNumber(date: string): number {
    const [y, m, d] = date.split("-").map(Number);
    return Date.UTC(y, m - 1, d) / 86_400_000;
}

export function dateFromDay(day: number): string {
    return new Date(day * 86_400_000).toISOString().slice(0, 10);
}

/** Index of the last observation on or before `date`, or -1. */
function lastOnOrBefore(series: SeriesPoint[], date: string): number {
    let lo = 0;
    let hi = series.length - 1;
    let found = -1;
    while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (series[mid][0] <= date) {
            found = mid;
            lo = mid + 1;
        } else hi = mid - 1;
    }
    return found;
}

function stdev(values: number[]): number {
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    return Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / (values.length - 1));
}

function annualise(returnPct: number, days: number): number | null {
    if (days < MIN_ANNUALISE_DAYS) return null;
    return (Math.pow(1 + returnPct / 100, 365 / days) - 1) * 100;
}

function statsFor(series: SeriesPoint[], start: string, end: string): LineStats {
    const startIndex = lastOnOrBefore(series, start);
    const endIndex = lastOnOrBefore(series, end);
    const startValue = series[startIndex][1];
    const endValue = series[endIndex][1];

    const path: number[] = [startValue];
    for (let i = startIndex + 1; i <= endIndex; i++) path.push(series[i][1]);

    const moves: number[] = [];
    for (let i = 1; i < path.length; i++) moves.push((path[i] / path[i - 1] - 1) * 100);

    let peak = path[0];
    let maxDrawdownPct = 0;
    for (const value of path) {
        if (value > peak) peak = value;
        maxDrawdownPct = Math.min(maxDrawdownPct, (value / peak - 1) * 100);
    }

    const returnPct = (endValue / startValue - 1) * 100;
    const windowDays = dayNumber(end) - dayNumber(start);

    const first = series[0];
    const last = series[series.length - 1];
    const inceptionReturnPct = (last[1] / first[1] - 1) * 100;

    return {
        start,
        startValue,
        endValue,
        returnPct,
        annualisedPct: annualise(returnPct, windowDays),
        volatilityPct: moves.length >= 5 ? stdev(moves) * Math.sqrt(252) : null,
        maxDrawdownPct,
        bestDayPct: moves.length ? Math.max(...moves) : null,
        worstDayPct: moves.length ? Math.min(...moves) : null,
        positiveDaysPct: moves.length ? (moves.filter((m) => m > 0).length / moves.length) * 100 : null,
        inceptionReturnPct,
        inceptionDate: first[0],
        inceptionAnnualisedPct: annualise(inceptionReturnPct, dayNumber(last[0]) - dayNumber(first[0])),
    };
}

/**
 * Compares the given lines over a window ending on the latest date in the data.
 *
 * With `align` on, every line starts on the same day: the later of the window
 * start and the day the youngest selected fund launched. That makes the return
 * figures like-for-like. With it off, each line starts at the window start or
 * its own launch, whichever is later, so a young fund shows a different period
 * from an older one.
 */
export function compareLines(lines: CompareLine[], range: RangeId, align: boolean): Comparison | null {
    const usable = lines.filter((line) => line.series.length >= 2);
    if (!usable.length) return null;

    const end = usable.reduce((latest, line) => {
        const lastDate = line.series[line.series.length - 1][0];
        return lastDate > latest ? lastDate : latest;
    }, "");

    const days = RANGES.find((r) => r.id === range)?.days ?? Infinity;
    const windowStart = Number.isFinite(days) ? dateFromDay(dayNumber(end) - days) : "0000-00-00";

    const fundFirstDates = usable.filter((l) => l.kind === "fund").map((l) => l.series[0][0]);
    const commonStart = fundFirstDates.reduce((latest, d) => (d > latest ? d : latest), windowStart);
    const sharedStart = windowStart > commonStart ? windowStart : commonStart;

    const starts: Record<string, string> = {};
    const excluded: string[] = [];
    const included: CompareLine[] = [];
    for (const line of usable) {
        const firstDate = line.series[0][0];
        const wanted = align ? sharedStart : windowStart;
        const start = firstDate > wanted ? firstDate : wanted;
        // An index that does not reach back to the shared start cannot be compared like-for-like.
        if (align && firstDate > sharedStart && line.kind === "index") {
            excluded.push(line.label);
            continue;
        }
        // The end date has to come after the start for a line to mean anything.
        if (start >= end) {
            excluded.push(line.label);
            continue;
        }
        starts[line.id] = start;
        included.push(line);
    }
    if (!included.length) return null;

    const stats: Record<string, LineStats> = {};
    for (const line of included) stats[line.id] = statsFor(line.series, starts[line.id], end);

    const earliest = included.reduce((min, l) => (starts[l.id] < min ? starts[l.id] : min), end);
    const dateSet = new Set<string>();
    for (const line of included) {
        dateSet.add(starts[line.id]);
        for (const [date] of line.series) if (date >= earliest && date <= end) dateSet.add(date);
    }
    const dates = [...dateSet].sort();

    const rebased: Record<string, (number | null)[]> = {};
    for (const line of included) {
        const base = stats[line.id].startValue;
        rebased[line.id] = dates.map((date) => {
            if (date < starts[line.id]) return null;
            const index = lastOnOrBefore(line.series, date);
            return index === -1 ? null : (line.series[index][1] / base) * 100;
        });
    }

    return { start: earliest, end, dates, rebased, stats, excluded };
}
