// Presentational pieces for IPO lists and pages. No client state, so they
// render on the server and their text is in the page HTML.

import Link from "next/link";
import { ArrowUpRight, CalendarDays } from "lucide-react";
import type { IpoDetail, IpoSummary } from "@/lib/ipo-data";
import { cn } from "@/lib/utils";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function shortDate(iso: string | null): string {
    if (!iso) return "–";
    const [, m, d] = iso.split("-").map(Number);
    return `${d} ${MONTHS[m - 1]}`;
}

export function longDate(iso: string | null): string {
    if (!iso) return "–";
    const [y, m, d] = iso.split("-").map(Number);
    return `${d} ${MONTHS[m - 1]} ${y}`;
}

export function rupees(value: number | null, digits = 0): string {
    if (value === null) return "–";
    return `₹${value.toLocaleString("en-IN", { maximumFractionDigits: digits })}`;
}

export function priceBand(ipo: Pick<IpoSummary, "priceLow" | "priceHigh" | "issuePrice">): string {
    if (ipo.issuePrice) return rupees(ipo.issuePrice);
    if (ipo.priceLow === null || ipo.priceHigh === null) return "To be announced";
    return ipo.priceLow === ipo.priceHigh ? rupees(ipo.priceHigh) : `${rupees(ipo.priceLow)} – ${rupees(ipo.priceHigh)}`;
}

/** Smallest application: one lot at the top of the price band. */
export function minInvestment(ipo: IpoSummary, detail?: IpoDetail | null): number | null {
    const lot = detail?.lotSize ?? null;
    const price = ipo.issuePrice ?? ipo.priceHigh;
    return lot && price ? lot * price : null;
}

export function timesText(times: number | null): string {
    if (times === null) return "–";
    return `${times >= 100 ? times.toFixed(0) : times.toFixed(2)}x`;
}

function daysFrom(today: string, iso: string): number {
    return Math.round((Date.parse(iso) - Date.parse(today)) / 86_400_000);
}

/** "Closes today", "Opens in 2 days", "Listed 24 Dec" and so on. */
export function whenText(ipo: IpoSummary, today: string): string {
    if (ipo.status === "open" && ipo.closeDate) {
        const d = daysFrom(today, ipo.closeDate);
        return d <= 0 ? "Closes today" : d === 1 ? "Closes tomorrow" : `Closes in ${d} days`;
    }
    if (ipo.status === "upcoming" && ipo.openDate) {
        const d = daysFrom(today, ipo.openDate);
        return d <= 0 ? "Opens today" : d === 1 ? "Opens tomorrow" : `Opens in ${d} days`;
    }
    if (ipo.listingDate) return ipo.listingDate <= today ? `Listed ${shortDate(ipo.listingDate)}` : `Lists ${shortDate(ipo.listingDate)}`;
    return ipo.closeDate ? `Closed ${shortDate(ipo.closeDate)}` : "Closed";
}

export function StatusBadge({ status }: { status: IpoSummary["status"] }) {
    const styles = {
        open: "border-emerald-200 bg-emerald-50 text-emerald-700",
        upcoming: "border-blue-200 bg-blue-50 text-blue-700",
        closed: "border-gray-200 bg-gray-50 text-gray-600",
    }[status];
    const label = { open: "Open now", upcoming: "Upcoming", closed: "Closed" }[status];
    return (
        <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold", styles)}>
            {status === "open" && <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />}
            {label}
        </span>
    );
}

export function BoardBadge({ board }: { board: IpoSummary["board"] }) {
    return (
        <span className={cn("rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider", board === "SME" ? "bg-purple-50 text-purple-700" : "bg-orange-50 text-[#e65100]")}>
            {board}
        </span>
    );
}

export function IpoCard({ ipo, detail, today }: { ipo: IpoSummary; detail?: IpoDetail | null; today: string }) {
    const min = minInvestment(ipo, detail);
    const subscribed = detail?.total?.times ?? null;
    // Only figures we actually have: a card never shows a row of dashes.
    const facts: { label: string; value: string; tone?: "good" }[] = [
        { label: ipo.issuePrice ? "Issue price" : "Price band", value: priceBand(ipo) },
    ];
    if (min) facts.push({ label: "Min. investment", value: rupees(min) });
    facts.push({ label: "Bidding", value: `${shortDate(ipo.openDate)} – ${shortDate(ipo.closeDate)}` });
    if (ipo.status === "upcoming") {
        if (detail?.lotSize) facts.push({ label: "Lot size", value: `${detail.lotSize.toLocaleString("en-IN")} shares` });
    } else if (subscribed !== null) {
        facts.push({ label: "Subscribed", value: timesText(subscribed), tone: subscribed >= 1 ? "good" : undefined });
    }
    if (ipo.status === "closed" && ipo.listingDate) facts.push({ label: "Listing", value: shortDate(ipo.listingDate) });
    if (facts.length % 2 === 1 && ipo.status !== "closed") facts.push({ label: "Board", value: ipo.board });

    return (
        <Link
            href={`/ipo/${encodeURIComponent(ipo.symbol)}`}
            className="group flex h-full flex-col rounded-2xl border border-gray-200 bg-white p-5 shadow-2xs transition-all hover:-translate-y-0.5 hover:border-[#fe9800] hover:shadow-md"
        >
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                        <StatusBadge status={ipo.status} />
                        <BoardBadge board={ipo.board} />
                    </div>
                    <h3 className="line-clamp-2 font-bold leading-snug text-[#1a2332] group-hover:text-[#e65100]">{ipo.name}</h3>
                    <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-gray-400">{ipo.symbol}</p>
                </div>
                <ArrowUpRight size={18} className="shrink-0 text-gray-300 transition-colors group-hover:text-[#fe9800]" />
            </div>

            <dl className="mb-4 mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                {facts.map((f) => (
                    <div key={f.label}>
                        <dt className="text-[11px] text-gray-400">{f.label}</dt>
                        <dd className={cn("font-bold tabular-nums", f.tone === "good" ? "text-emerald-700" : "text-[#1a2332]")}>{f.value}</dd>
                    </div>
                ))}
            </dl>

            <p className="mt-auto flex items-center gap-1.5 border-t border-gray-100 pt-3 text-xs font-semibold text-gray-500">
                <CalendarDays size={13} className="text-[#fe9800]" />
                {whenText(ipo, today)}
            </p>
        </Link>
    );
}
