// Live, upcoming and recently closed IPOs, from NSE's public IPO pages.
//
// NSE serves this JSON to its own website: a request needs the cookies its
// pages set, so each session starts by loading one page and reusing the
// cookies. Results are cached (lists 10 minutes, details 5) so the site sends
// NSE a handful of requests an hour, not one per visitor. IPO_SOURCE_ORIGIN
// can point at a different host serving the same paths (for example a proxy
// on the backend) without touching anything else.
//
// Server only: never import this from a client component.

import { unstable_cache } from "next/cache";

const NSE_ORIGIN = process.env.IPO_SOURCE_ORIGIN || "https://www.nseindia.com";
const NSE_PAGE = "/market-data/all-upcoming-issues-ipo";
const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const TIMEOUT_MS = 15_000;

export type IpoBoard = "Mainboard" | "SME";
export type IpoStatus = "open" | "upcoming" | "closed";

export interface IpoSummary {
    symbol: string;
    name: string;
    board: IpoBoard;
    status: IpoStatus;
    /** ISO dates (YYYY-MM-DD). */
    openDate: string | null;
    closeDate: string | null;
    listingDate: string | null;
    priceLow: number | null;
    priceHigh: number | null;
    /** Final issue price, once set. */
    issuePrice: number | null;
    issueType: string | null;
}

export interface SubscriptionRow {
    category: string;
    /** 0 for a main category, 1 for a part of one. */
    level: 0 | 1;
    sharesOffered: number | null;
    sharesBid: number | null;
    /** Times subscribed; null where NSE does not publish it (SME, sub-rows). */
    times: number | null;
    applications: number | null;
}

export interface IpoDetail extends IpoSummary {
    lotSize: number | null;
    faceValue: string | null;
    issueSize: string | null;
    bookType: string | null;
    tickSize: string | null;
    maxRetailAmount: string | null;
    employeeDiscount: string | null;
    upiCutoff: string | null;
    timings: string | null;
    leadManagers: string | null;
    sponsorBank: string | null;
    registrar: { name: string | null; address: string | null; contact: string | null };
    documents: { label: string; url: string }[];
    subscription: SubscriptionRow[];
    total: { times: number | null; sharesBid: number | null; applications: number | null } | null;
    /** When this detail was fetched (ISO). */
    fetchedAt: string;
}

export interface IpoLists {
    open: IpoSummary[];
    upcoming: IpoSummary[];
    closed: IpoSummary[];
    fetchedAt: string;
}

// ---------------------------------------------------------------------------
// Parsing helpers

const MONTHS: Record<string, string> = { jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06", jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12" };

/** "28-Dec-2026" or "22-DEC-2026" to "2026-12-28"; anything else to null. */
export function parseNseDate(value: unknown): string | null {
    if (typeof value !== "string") return null;
    const m = /^(\d{1,2})-([A-Za-z]{3})-(\d{4})/.exec(value.trim());
    if (!m) return null;
    const month = MONTHS[m[2].toLowerCase()];
    return month ? `${m[3]}-${month}-${m[1].padStart(2, "0")}` : null;
}

function toNum(value: unknown): number | null {
    if (typeof value === "number") return Number.isFinite(value) ? value : null;
    if (typeof value !== "string") return null;
    const cleaned = value.replace(/,/g, "").trim();
    if (!cleaned || cleaned === "-") return null;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
}

/** "Rs.100 to Rs.106", "Rs. 93 to Rs. 98 per Equity Share", "Rs.120" to a band. */
export function parsePriceBand(value: unknown): { low: number | null; high: number | null } {
    if (typeof value !== "string") return { low: null, high: null };
    const nums = [...value.replace(/,/g, "").matchAll(/(\d+(?:\.\d+)?)/g)].map((m) => Number(m[1]));
    if (!nums.length) return { low: null, high: null };
    return { low: Math.min(nums[0], nums[1] ?? nums[0]), high: Math.max(nums[0], nums[1] ?? nums[0]) };
}

/** NSE wraps many values in quotes and HTML; keep plain text. */
function clean(value: unknown): string | null {
    if (typeof value !== "string") return null;
    const text = value
        .replace(/<[^>]+>/g, " ")
        .replace(/^"+|"+$/g, "")
        .replace(/\s+/g, " ")
        .replace(/\bRs\.?\s*/gi, "₹")
        .trim();
    return text || null;
}

function boardOf(series: unknown): IpoBoard {
    return typeof series === "string" && /sme|^st$/i.test(series.trim()) ? "SME" : "Mainboard";
}

/** Today's date in India, as YYYY-MM-DD. */
export function todayInIndia(): string {
    return new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
}

function statusFor(open: string | null, close: string | null, today: string): IpoStatus {
    if (open && open > today) return "upcoming";
    if (close && close < today) return "closed";
    return open ? "open" : "upcoming";
}

// ---------------------------------------------------------------------------
// NSE session

let session: { origin: string; cookie: string; at: number } | null = null;

async function withTimeout(url: string, init: RequestInit): Promise<Response> {
    return fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
}

async function nseSession(fresh = false): Promise<{ origin: string; cookie: string }> {
    if (!fresh && session && Date.now() - session.at < 5 * 60_000) return session;
    const res = await withTimeout(NSE_ORIGIN + NSE_PAGE, { headers: { "User-Agent": UA, Accept: "text/html" }, redirect: "follow" });
    if (!res.ok) throw new Error(`NSE page returned ${res.status}`);
    // NSE may redirect to another host; its API lives on the same one.
    const origin = new URL(res.url).origin;
    const cookie = res.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
    session = { origin, cookie, at: Date.now() };
    return session;
}

async function nseJson<T>(path: string): Promise<T> {
    for (const fresh of [false, true]) {
        const { origin, cookie } = await nseSession(fresh);
        const res = await withTimeout(origin + path, {
            headers: { "User-Agent": UA, Accept: "application/json", Cookie: cookie, Referer: origin + NSE_PAGE },
        });
        if (res.ok) {
            const text = await res.text();
            try {
                return JSON.parse(text) as T;
            } catch {
                // An HTML page instead of JSON means the cookies went stale; retry once with new ones.
            }
        }
        if (fresh) throw new Error(`NSE ${path} returned ${res.status}`);
    }
    throw new Error(`NSE ${path} failed`);
}

// ---------------------------------------------------------------------------
// Lists

type Raw = Record<string, unknown>;

function fromUpcomingOrCurrent(row: Raw, today: string): IpoSummary | null {
    const symbol = typeof row.symbol === "string" ? row.symbol.trim() : "";
    if (!symbol) return null;
    const openDate = parseNseDate(row.issueStartDate);
    const closeDate = parseNseDate(row.issueEndDate);
    const band = parsePriceBand(row.issuePrice ?? row.priceBand);
    return {
        symbol,
        name: clean(row.companyName) ?? symbol,
        board: boardOf(row.series),
        status: statusFor(openDate, closeDate, today),
        openDate,
        closeDate,
        listingDate: null,
        priceLow: band.low,
        priceHigh: band.high,
        issuePrice: null,
        issueType: clean(row.issueType),
    };
}

function fromPast(row: Raw, today: string): IpoSummary | null {
    const symbol = typeof row.symbol === "string" ? row.symbol.trim() : "";
    const type = typeof row.securityType === "string" ? row.securityType : "";
    if (!symbol || !/^(equity|sme)$/i.test(type)) return null;
    const openDate = parseNseDate(row.ipoStartDate);
    const closeDate = parseNseDate(row.ipoEndDate);
    const band = parsePriceBand(row.priceRange);
    return {
        symbol,
        name: clean(row.company) ?? symbol,
        board: /sme/i.test(type) ? "SME" : "Mainboard",
        status: statusFor(openDate, closeDate, today),
        openDate,
        closeDate,
        listingDate: parseNseDate(row.listingDate),
        priceLow: band.low,
        priceHigh: band.high,
        issuePrice: toNum(row.issuePrice),
        issueType: clean(row.issueType),
    };
}

const CLOSED_WINDOW_DAYS = 45;

async function loadLists(): Promise<IpoLists> {
    const today = todayInIndia();
    const [current, upcoming, past] = await Promise.all([
        nseJson<Raw[]>("/api/ipo-current-issue").catch(() => [] as Raw[]),
        nseJson<Raw[]>("/api/all-upcoming-issues?category=ipo"),
        nseJson<Raw[]>("/api/public-past-issues").catch(() => [] as Raw[]),
    ]);

    // One entry per symbol; the current and upcoming lists win over the past list.
    const bySymbol = new Map<string, IpoSummary>();
    const cutoff = new Date(Date.parse(today) - CLOSED_WINDOW_DAYS * 86_400_000).toISOString().slice(0, 10);
    for (const row of Array.isArray(past) ? past : []) {
        const ipo = fromPast(row, today);
        if (ipo && ipo.closeDate && ipo.closeDate >= cutoff && !bySymbol.has(ipo.symbol)) bySymbol.set(ipo.symbol, ipo);
    }
    for (const row of [...(Array.isArray(upcoming) ? upcoming : []), ...(Array.isArray(current) ? current : [])]) {
        const ipo = fromUpcomingOrCurrent(row, today);
        if (!ipo) continue;
        const known = bySymbol.get(ipo.symbol);
        bySymbol.set(ipo.symbol, known ? { ...known, ...ipo, listingDate: known.listingDate, issuePrice: known.issuePrice } : ipo);
    }

    const all = [...bySymbol.values()];
    const byOpen = (a: IpoSummary, b: IpoSummary) => (a.openDate ?? "").localeCompare(b.openDate ?? "");
    return {
        open: all.filter((i) => i.status === "open").sort((a, b) => (a.closeDate ?? "").localeCompare(b.closeDate ?? "")),
        upcoming: all.filter((i) => i.status === "upcoming").sort(byOpen),
        closed: all.filter((i) => i.status === "closed").sort((a, b) => byOpen(b, a)),
        fetchedAt: new Date().toISOString(),
    };
}

/** Every IPO open today, coming up, or closed in the last 45 days. Null if NSE cannot be reached. */
export const getIpoLists = unstable_cache(
    async (): Promise<IpoLists | null> => {
        try {
            return await loadLists();
        } catch (error) {
            console.error("[ipo] loading lists failed:", error);
            return null;
        }
    },
    ["ipo-lists-v2"],
    { revalidate: 600, tags: ["ipo"] },
);

// ---------------------------------------------------------------------------
// Detail

function info(list: Raw[], ...titles: string[]): string | null {
    for (const title of titles) {
        const row = list.find((r) => typeof r.title === "string" && r.title.trim().toLowerCase().startsWith(title.toLowerCase()));
        const value = clean(row?.value);
        if (value) return value;
    }
    return null;
}

const DOCUMENT_TITLES = ["Red Herring Prospectus", "Ratios / Basis of Issue Price", "Anchor Allocation Report", "Sample Application Forms", "Bidding Centers"];

// NSE files "0.00x" when it has not published the shares offered (seen on
// closed SME issues), even though bids came in. That is not a real multiple.
function realTimes(times: number | null, sharesBid: number | null): number | null {
    return times === 0 && (sharesBid ?? 0) > 0 ? null : times;
}

function parseSubscription(rows: Raw[], board: IpoBoard, activeCat: Raw[]): SubscriptionRow[] {
    // activeCat carries "times subscribed" for every category, SME included.
    const timesByKey = new Map<string, number | null>();
    for (const r of activeCat) {
        if (typeof r.category === "string") timesByKey.set(`${r.srNo ?? ""}|${r.category}`, toNum(r.noOfTotalMeant));
    }
    return rows
        .filter((r) => typeof r.category === "string" && r.category !== "Total")
        .map((r) => {
            const srNo = typeof r.srNo === "string" ? r.srNo : "";
            const level: 0 | 1 = /^\d+$/.test(srNo) ? 0 : 1;
            const times = board === "Mainboard" ? toNum(r.noOfTime) : (timesByKey.get(`${srNo}|${r.category}`) ?? null);
            const sharesBid = toNum(r.noOfsharesBid ?? r.noOfshareBid);
            return {
                category: clean(r.category) ?? "",
                level,
                sharesOffered: toNum(r.noOfSharesOffered),
                sharesBid,
                // A main category's 0.00x with no bids is real; a part-row's blank is not.
                times: level === 0 ? realTimes(times, sharesBid) : times !== null && times > 0 ? times : null,
                applications: toNum(r.noofapplication),
            };
        });
}

async function loadDetail(symbol: string, board: IpoBoard): Promise<IpoDetail | null> {
    const series = board === "SME" ? "SME" : "EQ";
    const raw = await nseJson<Raw>(`/api/ipo-detail?symbol=${encodeURIComponent(symbol)}&series=${series}`);
    const list = ((raw.issueInfo as Raw | undefined)?.dataList as Raw[] | undefined) ?? [];
    const name = typeof list[0]?.title === "string" && !list[0].value ? clean(list[0].title) : null;
    if (!list.length || !info(list, "Symbol")) return null;

    const period = info(list, "Issue Period") ?? "";
    const [openText, closeText] = period.split(/\s+to\s+/i);
    const band = parsePriceBand(info(list, "Price Range", "Price Band", "Issue Price"));
    const lot = toNum((info(list, "Bid Lot", "Lot Size", "Minimum Order Quantity") ?? "").match(/[\d,]+/)?.[0] ?? null);
    const today = todayInIndia();
    const openDate = parseNseDate(openText);
    const closeDate = parseNseDate(closeText);

    const bids = Array.isArray(raw.bidDetails) ? (raw.bidDetails as Raw[]) : [];
    const activeCat = (((raw.activeCat as Raw | undefined)?.dataList as Raw[] | undefined) ?? []).slice(1);
    const totalRow = bids.find((r) => r.category === "Total");
    const totalActive = activeCat.find((r) => r.category === "Total");
    const totalBid = totalRow ? toNum(totalRow.noOfsharesBid ?? totalRow.noOfshareBid) : null;
    const total = totalRow
        ? {
              times: realTimes(toNum(totalRow.noOfTime) ?? toNum(totalActive?.noOfTotalMeant), totalBid),
              sharesBid: totalBid,
              applications: toNum(totalRow.noofapplication),
          }
        : null;

    const documents = DOCUMENT_TITLES.flatMap((title) => {
        const row = list.find((r) => typeof r.title === "string" && r.title.trim().startsWith(title));
        const url = typeof row?.value === "string" ? row.value.trim() : "";
        return /^https:\/\/[a-z0-9.-]*nseindia\.com\//i.test(url) ? [{ label: title, url }] : [];
    });

    return {
        symbol,
        name: name ?? symbol,
        board,
        status: statusFor(openDate, closeDate, today),
        openDate,
        closeDate,
        listingDate: null,
        priceLow: band.low,
        priceHigh: band.high,
        issuePrice: null,
        issueType: null,
        lotSize: lot,
        faceValue: info(list, "Face Value"),
        issueSize: info(list, "Issue Size"),
        bookType: info(list, "Issue Type"),
        tickSize: info(list, "Tick Size"),
        maxRetailAmount: info(list, "Maximum Subscription Amount for Retail"),
        employeeDiscount: info(list, "Discount"),
        upiCutoff: info(list, "Cut-off time for UPI"),
        timings: info(list, "IPO Market Timings"),
        leadManagers: info(list, "Book Running Lead Managers"),
        sponsorBank: info(list, "Sponsor Bank"),
        registrar: { name: info(list, "Name of the Registrar"), address: info(list, "Address of the Registrar"), contact: info(list, "Contact person") },
        documents,
        subscription: parseSubscription(bids, board, activeCat),
        total: total && (total.sharesBid || total.applications) ? total : null,
        fetchedAt: new Date().toISOString(),
    };
}

/** Full detail for one IPO, or null if NSE has no such issue or cannot be reached. */
export const getIpoDetail = unstable_cache(
    async (symbol: string, board: IpoBoard): Promise<IpoDetail | null> => {
        try {
            return await loadDetail(symbol, board);
        } catch (error) {
            console.error(`[ipo] loading ${symbol} failed:`, error);
            return null;
        }
    },
    ["ipo-detail-v3"],
    { revalidate: 300, tags: ["ipo"] },
);

/** The lists, with lot size and subscription filled in for open and upcoming issues. */
export async function getIpoListsWithDetail(): Promise<(IpoLists & { details: Record<string, IpoDetail> }) | null> {
    const lists = await getIpoLists();
    if (!lists) return null;
    const wanted = [...lists.open, ...lists.upcoming].slice(0, 16).concat(lists.closed.slice(0, 6));
    const details: Record<string, IpoDetail> = {};
    // A few at a time, to stay polite to NSE on a cold cache.
    for (let i = 0; i < wanted.length; i += 4) {
        const batch = await Promise.all(wanted.slice(i, i + 4).map((ipo) => getIpoDetail(ipo.symbol, ipo.board)));
        batch.forEach((d, j) => {
            if (d) details[wanted[i + j].symbol] = d;
        });
    }
    return { ...lists, details };
}

/** Finds an IPO in the lists to learn its board; falls back to trying both. */
export async function findIpo(symbol: string): Promise<{ summary: IpoSummary | null; detail: IpoDetail | null }> {
    const upper = symbol.toUpperCase();
    const lists = await getIpoLists();
    const summary = lists ? ([...lists.open, ...lists.upcoming, ...lists.closed].find((i) => i.symbol === upper) ?? null) : null;
    const boards: IpoBoard[] = summary ? [summary.board] : ["Mainboard", "SME"];
    for (const board of boards) {
        const detail = await getIpoDetail(upper, board);
        if (detail) {
            // The list knows the listing date and final price; the detail page does not.
            return { summary, detail: summary ? { ...detail, name: summary.name || detail.name, listingDate: summary.listingDate, issuePrice: summary.issuePrice, issueType: summary.issueType } : detail };
        }
    }
    return { summary, detail: null };
}
