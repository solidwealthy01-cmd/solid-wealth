import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Info } from "lucide-react";
import { IpoCard } from "@/components/ipo/ipo-ui";
import { JsonLd } from "@/components/seo/json-ld";
import { getIpoListsWithDetail, todayInIndia, type IpoSummary } from "@/lib/ipo-data";
import { breadcrumbJsonLd, faqJsonLd, pageMetadata } from "@/lib/seo";

export const revalidate = 600;

export const metadata: Metadata = pageMetadata({
    title: "Live & Upcoming IPOs — Price Band, Lot Size, Subscription",
    description:
        "Every IPO open for bidding today and coming up next on NSE, mainboard and SME: price band, lot size, minimum investment, dates and live subscription by investor category.",
    path: "/ipo",
    keywords: ["upcoming ipo", "live ipo", "current ipo", "ipo subscription status", "sme ipo", "ipo calendar india", "nse ipo"],
});

const FAQS = [
    {
        question: "How do I apply for an IPO?",
        answer:
            "Through your bank's net banking (ASBA) or your broker's app using a UPI mandate. You bid for one or more lots within the price band, the money is blocked in your account, and it is debited only if you are allotted shares. Approve the UPI mandate before the cut-off time on the last day.",
    },
    {
        question: "What does 'subscribed 3x' mean?",
        answer:
            "Investors have bid for three times the shares on offer in that category. The higher the subscription in the retail category, the lower the chance that any one application gets an allotment.",
    },
    {
        question: "What is the difference between a mainboard and an SME IPO?",
        answer:
            "Mainboard IPOs list on NSE's main market. SME IPOs list on NSE Emerge, for smaller companies, with larger lot sizes, a higher minimum investment, lighter disclosure and usually thinner trading after listing.",
    },
];

function Section({ id, title, note, ipos, details, today, empty }: { id: string; title: string; note: string; ipos: IpoSummary[]; details: Record<string, Parameters<typeof IpoCard>[0]["detail"]>; today: string; empty: string }) {
    return (
        <section id={id} className="scroll-mt-28">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                <div>
                    <h2 className="font-display text-xl font-black text-[#1a2332] sm:text-2xl">
                        {title} <span className="ml-1 align-middle text-sm font-bold text-gray-400">{ipos.length}</span>
                    </h2>
                    <p className="text-sm text-gray-500">{note}</p>
                </div>
            </div>
            {ipos.length ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {ipos.map((ipo) => (
                        <IpoCard key={ipo.symbol} ipo={ipo} detail={details[ipo.symbol]} today={today} />
                    ))}
                </div>
            ) : (
                <p className="rounded-2xl border border-dashed border-gray-300 bg-white/60 p-6 text-sm text-gray-500">{empty}</p>
            )}
        </section>
    );
}

export default async function IpoPage() {
    const data = await getIpoListsWithDetail();
    const today = todayInIndia();
    const nextOpen = data?.upcoming[0]?.openDate;

    return (
        <div className="min-h-screen bg-[#FFFDF7] pb-20 pt-28 sm:pt-36">
            <JsonLd data={[breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "IPOs", path: "/ipo" }]), faqJsonLd(FAQS)]} />
            <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
                <header className="space-y-4">
                    <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-semibold text-gray-500">
                        <Link href="/" className="hover:text-[#fe9800]">
                            Home
                        </Link>
                        <ChevronRight className="size-3 text-gray-400" />
                        <span className="font-bold text-gray-900">IPOs</span>
                    </nav>
                    <div className="flex flex-wrap items-end justify-between gap-6">
                        <div className="max-w-2xl">
                            <h1 className="font-display text-3xl font-black tracking-tight text-[#1a2332] sm:text-4xl md:text-5xl">Live &amp; upcoming IPOs</h1>
                            <p className="mt-3 text-base leading-relaxed text-gray-600">
                                Every IPO open for bidding on NSE today and coming up next, mainboard and SME. Open one for its lot size, dates, documents and live subscription by investor category.
                            </p>
                        </div>
                        {data && (
                            <nav aria-label="Jump to" className="flex flex-wrap gap-2">
                                {[
                                    { href: "#open", label: "Open now", n: data.open.length },
                                    { href: "#upcoming", label: "Upcoming", n: data.upcoming.length },
                                    { href: "#closed", label: "Recently closed", n: data.closed.length },
                                ].map((l) => (
                                    <a key={l.href} href={l.href} className="rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-bold text-gray-700 hover:border-[#fe9800] hover:text-[#e65100]">
                                        {l.label} <span className="text-gray-400">{l.n}</span>
                                    </a>
                                ))}
                            </nav>
                        )}
                    </div>
                </header>

                {data ? (
                    <>
                        <Section
                            id="open"
                            title="Open now"
                            note="Bidding is on. Subscription figures update through the day."
                            ipos={data.open}
                            details={data.details}
                            today={today}
                            empty={nextOpen ? `No IPO is open for bidding today. The next one opens on ${new Date(`${nextOpen}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", timeZone: "UTC" })}.` : "No IPO is open for bidding today."}
                        />
                        <Section id="upcoming" title="Upcoming" note="Announced, with dates and a price band where set." ipos={data.upcoming} details={data.details} today={today} empty="No upcoming IPOs have been announced yet." />
                        <Section id="closed" title="Recently closed" note="Closed in the last 45 days, with listing dates once known." ipos={data.closed} details={data.details} today={today} empty="No IPOs closed in the last 45 days." />
                    </>
                ) : (
                    <p className="rounded-2xl border border-orange-200 bg-orange-50 p-6 text-sm text-gray-700">
                        IPO data could not be loaded from NSE right now. Please try again in a few minutes.
                    </p>
                )}

                <section className="grid gap-8 border-t border-gray-200 pt-10 lg:grid-cols-12">
                    <div className="lg:col-span-7">
                        <h2 className="font-display text-xl font-black text-[#1a2332] sm:text-2xl">IPO basics</h2>
                        <div className="mt-4 divide-y divide-gray-200 border-y border-gray-200">
                            {FAQS.map((f) => (
                                <details key={f.question} className="group py-4">
                                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-[#1a2332] [&::-webkit-details-marker]:hidden">
                                        {f.question}
                                        <span aria-hidden className="text-lg text-[#fe9800] transition-transform group-open:rotate-45">+</span>
                                    </summary>
                                    <p className="mt-2 text-sm leading-relaxed text-gray-600">{f.answer}</p>
                                </details>
                            ))}
                        </div>
                    </div>
                    <aside className="flex gap-3 self-start rounded-2xl border border-gray-200 bg-white p-5 text-xs leading-relaxed text-gray-500 lg:col-span-5">
                        <Info size={16} className="mt-0.5 shrink-0 text-gray-400" />
                        <p>
                            Data from NSE&apos;s public IPO pages, refreshed about every 10 minutes{data ? `; last updated ${new Date(data.fetchedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} IST` : ""}. BSE-only issues are not included. This is information, not a recommendation to apply for any IPO. Read the red herring prospectus before you invest; investments in securities are subject to market risks.
                        </p>
                    </aside>
                </section>
            </div>
        </div>
    );
}
