// Homepage "Markets today": IPOs open now, IPOs coming up and the top SIP fund
// in each category. Everything is clickable through to its full detail page.

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { IpoCard, longDate } from "@/components/ipo/ipo-ui";
import { TopSipRow } from "@/components/sip/top-sip-ui";
import { MarketsTodayTabs, type MarketsTab } from "@/components/sections/markets-today-tabs";
import { getIpoListsWithDetail, todayInIndia } from "@/lib/ipo-data";
import { getTopSipFunds } from "@/lib/top-sip-funds";

function Empty({ children }: { children: React.ReactNode }) {
    return <p className="rounded-2xl border border-dashed border-gray-300 bg-white/70 p-6 text-center text-sm text-gray-500">{children}</p>;
}

function ViewAll({ href, label }: { href: string; label: string }) {
    return (
        <div className="mt-6 text-center">
            <Link href={href} className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-5 py-2.5 text-sm font-bold text-[#1a2332] hover:border-[#fe9800] hover:text-[#e65100]">
                {label} <ArrowRight size={15} />
            </Link>
        </div>
    );
}

export async function MarketsTodaySection() {
    const [ipos, sips] = await Promise.all([getIpoListsWithDetail(), getTopSipFunds()]);
    const today = todayInIndia();

    const grid = (list: NonNullable<typeof ipos>["open"]) => (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.slice(0, 3).map((ipo) => (
                <IpoCard key={ipo.symbol} ipo={ipo} detail={ipos?.details[ipo.symbol]} today={today} />
            ))}
        </div>
    );

    const tabs: MarketsTab[] = [
        {
            id: "live",
            label: "Live IPOs",
            live: !!ipos?.open.length,
            count: ipos?.open.length,
            panel: !ipos ? (
                <Empty>IPO data is not available right now.</Empty>
            ) : ipos.open.length ? (
                <>
                    {grid(ipos.open)}
                    <ViewAll href="/ipo#open" label="All open IPOs" />
                </>
            ) : (
                <>
                    <Empty>No IPO is open for bidding today{ipos.upcoming[0]?.openDate ? `; the next opens on ${longDate(ipos.upcoming[0].openDate)}` : ""}.</Empty>
                    {ipos.closed.length > 0 && (
                        <>
                            <p className="mb-3 mt-6 text-sm font-bold text-gray-500">Recently closed</p>
                            {grid(ipos.closed)}
                        </>
                    )}
                    <ViewAll href="/ipo" label="All IPOs" />
                </>
            ),
        },
        {
            id: "upcoming",
            label: "Upcoming IPOs",
            count: ipos?.upcoming.length,
            panel: !ipos ? (
                <Empty>IPO data is not available right now.</Empty>
            ) : ipos.upcoming.length ? (
                <>
                    {grid(ipos.upcoming)}
                    <ViewAll href="/ipo#upcoming" label="All upcoming IPOs" />
                </>
            ) : (
                <Empty>No upcoming IPOs have been announced yet.</Empty>
            ),
        },
        {
            id: "sip",
            label: "Top SIP funds",
            panel: sips ? (
                <>
                    <ol className="grid gap-2 lg:grid-cols-2">
                        {sips.groups.map((g) => (
                            <li key={g.id}>
                                <TopSipRow fund={g.funds[0]} rank={1} compact categoryLabel={g.label} />
                            </li>
                        ))}
                    </ol>
                    <p className="mt-3 text-center text-xs text-gray-400">The top fund in each category by 5-year return; 3Y and 5Y are annualised. Past performance is not a guide to future returns.</p>
                    <ViewAll href="/top-sip-funds" label="Top 5 in every category" />
                </>
            ) : (
                <Empty>Fund data is not available right now.</Empty>
            ),
        },
    ];

    return (
        <section id="markets-today" className="bg-[#FFFDF7] py-16 sm:py-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="mx-auto mb-8 max-w-2xl text-center">
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#fe9800]">Markets today</p>
                    <h2 className="font-display mt-2 text-3xl font-black tracking-tight text-[#1a2332] sm:text-4xl">IPOs and top SIP funds, live</h2>
                    <p className="mt-3 text-gray-600">What is open for bidding, what is coming next, and the funds leading each category. Tap any one for the full details.</p>
                </div>
                <MarketsTodayTabs tabs={tabs} />
            </div>
        </section>
    );
}
