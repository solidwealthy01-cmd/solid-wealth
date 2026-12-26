// SIF (Specialised Investment Fund) NAV and index data for the compare page.
//
// AMFI's public NAV file does not list SIFs, so the NAV history comes from a
// published dataset instead. Everything that knows where it lives and what
// shape it has is in this file: to move to another source, change the two URLs
// (SIF_DATA_URL / SIF_INDICES_URL) or rewrite `normalise*` here; the rest of the
// site only sees the types below.

export type SeriesPoint = [date: string, value: number];

export interface SifFund {
    code: string;
    /** Display name without the plan/option boilerplate. */
    name: string;
    /** Fund house / SIF brand, e.g. "Altiva SIF". */
    amc: string;
    /** Strategy, e.g. "Hybrid Long-Short". */
    strategy: string;
    series: SeriesPoint[];
}

export interface SifIndex {
    id: string;
    name: string;
    sub: string;
    series: SeriesPoint[];
}

export interface SifDataset {
    /** Date of the latest NAV in the data, YYYY-MM-DD. */
    asOf: string;
    funds: SifFund[];
    indices: SifIndex[];
}

const DEFAULT_BASE = "https://raw.githubusercontent.com/investingtfd/sif-tracker/main/site";
const DATA_URL = process.env.SIF_DATA_URL || `${DEFAULT_BASE}/data.json`;
const INDICES_URL = process.env.SIF_INDICES_URL || `${DEFAULT_BASE}/indices.json`;

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function cleanSeries(points: Array<[unknown, unknown]>): SeriesPoint[] {
    const byDate = new Map<string, number>();
    for (const [date, value] of points) {
        if (typeof date === "string" && DATE.test(date) && typeof value === "number" && Number.isFinite(value) && value > 0) {
            byDate.set(date, value);
        }
    }
    return [...byDate.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1));
}

// "qsif Equity Long Short Fund - Growth Option - Regular Plan" -> "qsif Equity Long-Short Fund".
// Every fund in the data is the Regular Plan, Growth option, so those words add nothing.
export function cleanFundName(raw: string): string {
    // Some AMCs file names in capitals.
    const spelled = raw === raw.toUpperCase() ? raw.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()) : raw;
    const name = spelled
        .replace(/\b(regular\s*plan|regular|growth\s*option|growth|plan)\b/gi, " ")
        .replace(/\bLong\s*[-–]?\s*Short\b/gi, "Long-Short")
        .replace(/Ex-\s+Top/gi, "Ex-Top")
        .replace(/[-–]\s*[-–]/g, "-")
        .replace(/\s*[-–]\s*$/g, "")
        .replace(/^\s*[-–]\s*/g, "")
        .replace(/\s+[-–]\s+/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    return name.replace(/-\s*$/, "").trim();
}

function strategyOf(category: string): string {
    if (/active asset allocator/i.test(category)) return "Active Asset Allocator";
    if (/ex-top 100/i.test(category)) return "Equity Ex-Top 100 Long-Short";
    if (/sector rotation/i.test(category)) return "Sector Rotation Long-Short";
    if (/hybrid/i.test(category)) return "Hybrid Long-Short";
    return "Equity Long-Short";
}

function normaliseFunds(raw: unknown): { funds: SifFund[]; asOf: string } | null {
    if (!isRecord(raw) || !Array.isArray(raw.schemes)) return null;
    const funds: SifFund[] = [];
    let asOf = "";
    for (const item of raw.schemes) {
        if (!isRecord(item) || !Array.isArray(item.series)) continue;
        const code = item.scheme_code;
        const name = item.scheme_name;
        if (typeof code !== "string" || typeof name !== "string") continue;
        const series = cleanSeries(
            item.series.map((p: unknown): [unknown, unknown] => (isRecord(p) ? [p.date, p.nav] : [undefined, undefined])),
        );
        if (series.length < 2) continue;
        if (series[series.length - 1][0] > asOf) asOf = series[series.length - 1][0];
        funds.push({
            code,
            name: cleanFundName(name),
            amc: typeof item.provider === "string" ? item.provider : "Other",
            strategy: strategyOf(typeof item.category === "string" ? item.category : ""),
            series,
        });
    }
    return funds.length ? { funds, asOf } : null;
}

function normaliseIndices(raw: unknown): SifIndex[] {
    if (!isRecord(raw) || !isRecord(raw.indices)) return [];
    const indices: SifIndex[] = [];
    for (const [id, item] of Object.entries(raw.indices)) {
        if (!isRecord(item) || !Array.isArray(item.series) || typeof item.name !== "string") continue;
        const series = cleanSeries(item.series.map((p: unknown): [unknown, unknown] => (Array.isArray(p) ? [p[0], p[1]] : [undefined, undefined])));
        if (series.length < 2) continue;
        indices.push({ id, name: item.name, sub: typeof item.sub === "string" ? item.sub : "", series });
    }
    // Broad-market benchmarks first.
    const order = ["nifty50", "nifty500", "nifty100", "midsmall400"];
    const rank = (id: string) => {
        const position = order.indexOf(id);
        return position === -1 ? order.length : position;
    };
    return indices.sort((a, b) => rank(a.id) - rank(b.id));
}

async function getJson(url: string): Promise<unknown> {
    const res = await fetch(url, { next: { revalidate: 3600 } });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return res.json();
}

/** Returns null when the NAV data cannot be loaded, so the page can say so instead of crashing. */
export async function getSifDataset(): Promise<SifDataset | null> {
    try {
        const [fundsRaw, indicesRaw] = await Promise.all([
            getJson(DATA_URL),
            getJson(INDICES_URL).catch(() => null), // the funds are still useful without benchmarks
        ]);
        const parsed = normaliseFunds(fundsRaw);
        if (!parsed) return null;
        return { asOf: parsed.asOf, funds: parsed.funds, indices: normaliseIndices(indicesRaw) };
    } catch (error) {
        console.error("[sif-data] could not load SIF data:", error);
        return null;
    }
}
