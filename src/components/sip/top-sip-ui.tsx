// A ranked row for the Top SIP funds lists. Renders on the server.

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { shortSchemeName, type TopSipFund } from "@/lib/top-sip-funds";
import { cn } from "@/lib/utils";

function pct(value: number | null): string {
    return value === null ? "–" : `${value.toFixed(2)}%`;
}

function aum(value: number | null): string {
    if (value === null) return "–";
    return value >= 1000 ? `₹${(value / 1000).toFixed(1)}k cr` : `₹${Math.round(value).toLocaleString("en-IN")} cr`;
}

// compact: the home page's "best in each category" list, two to a row. Every
// fund there is #1, so the rank badge and the 1Y column make way for the name.
export function TopSipRow({ fund, rank, compact, categoryLabel }: { fund: TopSipFund; rank: number; compact?: boolean; categoryLabel?: string }) {
    const columns = [
        ...(compact ? [] : [{ label: "1Y", value: fund.return1y, hideOnMobile: true }]),
        { label: "3Y", value: fund.return3y, hideOnMobile: true },
        { label: "5Y", value: fund.return5y, hideOnMobile: false },
    ];
    return (
        <Link
            href={fund.href}
            className={cn(
                "group grid items-center gap-x-4 gap-y-2 rounded-xl border border-gray-200 bg-white px-4 py-3.5 transition-colors hover:border-[#fe9800] hover:bg-orange-50/30",
                compact ? "grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1fr)_repeat(2,4.5rem)_auto]" : "grid-cols-[auto_minmax(0,1fr)_auto] sm:grid-cols-[auto_minmax(0,1fr)_repeat(3,5.5rem)_auto]",
            )}
        >
            {!compact && <span className={cn("flex size-8 items-center justify-center rounded-full text-sm font-black", rank === 1 ? "bg-[#fe9800] text-white" : "bg-gray-100 text-gray-500")}>{rank}</span>}
            <span className="min-w-0">
                <span className={cn("block font-bold leading-snug text-[#1a2332] group-hover:text-[#e65100]", compact ? "line-clamp-2" : "truncate")}>{shortSchemeName(fund.scheme)}</span>
                <span className="block truncate text-[11px] text-gray-400">
                    {compact ? (categoryLabel ?? fund.category.replace(/^(Equity|Hybrid): /, "")) : `AUM ${aum(fund.aumCrore)} · Expense ratio ${fund.terPercent !== null ? `${fund.terPercent.toFixed(2)}%` : "–"}${fund.rating ? ` · ${fund.rating}` : ""}`}
                </span>
            </span>
            {columns.map((r) => (
                <span key={r.label} className={cn("text-right", r.hideOnMobile && "hidden sm:block", !r.hideOnMobile && (compact ? "col-start-2 row-start-1 sm:col-auto sm:row-auto" : "col-start-3 row-start-1 sm:col-auto sm:row-auto"))}>
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-gray-400">{r.label}</span>
                    <span className={cn("block font-bold tabular-nums", r.value !== null && r.value < 0 ? "text-red-600" : r.label === "5Y" ? "text-emerald-700" : "text-[#1a2332]")}>{pct(r.value)}</span>
                </span>
            ))}
            <ArrowUpRight size={16} className="hidden shrink-0 text-gray-300 group-hover:text-[#fe9800] sm:block" />
        </Link>
    );
}
