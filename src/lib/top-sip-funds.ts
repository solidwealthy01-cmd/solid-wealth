// "Top SIP funds": the best long-run performers in the categories people most
// often pick for a SIP, from the site's own /api/mutual-fund-performance/ data.
//
// Ranked by 5-year return (3-year as a tie-break) among funds with at least
// MIN_AUM_CRORE under management, so a tiny fund with one lucky year does not
// top the list. Server only.

import { API_BASE_URL } from "@/lib/api-config";
import type { FundPerformance } from "@/lib/mutual-fund-performance";

export const MIN_AUM_CRORE = 500;
export const PER_CATEGORY = 5;

export const SIP_CATEGORIES: { id: string; label: string; category: string; blurb: string }[] = [
    { id: "large-cap", label: "Large Cap", category: "Equity: Large Cap", blurb: "India's 100 largest companies; the steadiest equity choice." },
    { id: "flexi-cap", label: "Flexi Cap", category: "Equity: Flexi Cap", blurb: "Free to move across company sizes as the manager sees fit." },
    { id: "large-mid", label: "Large & Mid Cap", category: "Equity: Large and Mid Cap", blurb: "At least 35% each in large and mid-sized companies." },
    { id: "mid-cap", label: "Mid Cap", category: "Equity: Mid Cap", blurb: "Companies ranked 101 to 250; more growth, more swings." },
    { id: "small-cap", label: "Small Cap", category: "Equity: Small Cap", blurb: "Smaller companies; the bumpiest ride, for long horizons." },
    { id: "elss", label: "ELSS (tax saving)", category: "Equity: ELSS", blurb: "Equity with a 3-year lock-in and a tax deduction under the old regime." },
    { id: "value", label: "Value", category: "Equity: Value", blurb: "Companies bought below what the manager thinks they are worth." },
    { id: "hybrid", label: "Aggressive Hybrid", category: "Hybrid: Aggressive", blurb: "65–80% equity with the rest in debt, for a smoother path." },
];

export interface TopSipFund {
    scheme: string;
    category: string;
    aumCrore: number | null;
    terPercent: number | null;
    rating: string | null;
    launchDate: string | null;
    return1y: number | null;
    return3y: number | null;
    return5y: number | null;
    return10y: number | null;
    /** Link to the full fund card. */
    href: string;
}

export interface TopSipData {
    groups: { id: string; label: string; category: string; blurb: string; funds: TopSipFund[] }[];
    /** Date the backend's data was uploaded. */
    asOf: string | null;
}

function num(value: string | null | undefined): number | null {
    if (value === null || value === undefined || value === "") return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
}

export async function getTopSipFunds(): Promise<TopSipData | null> {
    if (!API_BASE_URL) return null;
    try {
        const res = await fetch(`${API_BASE_URL}/api/mutual-fund-performance/`, { next: { revalidate: 3600 } });
        if (!res.ok) throw new Error(`fund performance returned ${res.status}`);
        const rows = (await res.json()) as FundPerformance[];
        const asOf = rows.reduce<string | null>((latest, r) => (r.created_at && (!latest || r.created_at > latest) ? r.created_at : latest), null);

        const groups = SIP_CATEGORIES.map((group) => {
            const funds = rows
                .filter((r) => r.category === group.category && num(r.return_5yr) !== null && (num(r.aum_crore) ?? 0) >= MIN_AUM_CRORE)
                .sort((a, b) => num(b.return_5yr)! - num(a.return_5yr)! || (num(b.return_3yr) ?? -Infinity) - (num(a.return_3yr) ?? -Infinity))
                .slice(0, PER_CATEGORY)
                .map(
                    (r): TopSipFund => ({
                        scheme: r.scheme_name,
                        category: r.category,
                        aumCrore: num(r.aum_crore),
                        terPercent: num(r.ter_percent),
                        rating: r.rating,
                        launchDate: r.launch_date,
                        return1y: num(r.return_1yr),
                        return3y: num(r.return_3yr),
                        return5y: num(r.return_5yr),
                        return10y: num(r.return_10yr),
                        href: `/mutual-funds/fund-card?${new URLSearchParams({ category: r.category, scheme: r.scheme_name })}`,
                    }),
                );
            return { ...group, funds };
        }).filter((g) => g.funds.length > 0);

        return { groups, asOf: asOf ? asOf.slice(0, 10) : null };
    } catch (error) {
        console.error("[top-sip] loading fund performance failed:", error);
        return null;
    }
}

/** "360 ONE Dynamic Term Fund - Regular Plan - Growth Option" to "360 ONE Dynamic Term Fund". */
export function shortSchemeName(name: string): string {
    // Every fund here is a Regular plan, Growth option, so that tail adds nothing:
    // "X Fund- Growth Plan -Growth Option", "X Fund-Regular Plan-Growth Option",
    // "X Fund Regular Plan Growth" all become "X Fund".
    const short = name
        .split(/\s+-\s+/)[0]
        .replace(/\s*-?\s*\b(regular|growth)\b(\s*(plan|option))?([\s-]*\b(regular|growth)\b(\s*(plan|option))?)*\s*$/i, "")
        .replace(/[\s-]+$/, "")
        .replace(/\s{2,}/g, " ")
        .trim();
    return short || name.trim();
}
