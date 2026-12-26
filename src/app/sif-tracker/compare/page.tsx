import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { SifCompare, type InitialSelection } from "@/components/sif/sif-compare";
import { JsonLd } from "@/components/seo/json-ld";
import { MAX_FUNDS, RANGES, type RangeId } from "@/lib/sif-compare";
import { getSifDataset, type SifDataset } from "@/lib/sif-data";
import { breadcrumbJsonLd, faqJsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
    title: "Compare SIFs — Specialised Investment Fund Returns",
    description:
        "Compare up to 5 Specialised Investment Funds side by side against Nifty 50 and Nifty 500. Growth of ₹100, returns, volatility and largest fall on one page.",
    path: "/sif-tracker/compare",
    keywords: ["sif comparison", "compare sif funds", "specialised investment fund returns", "sif vs nifty 50", "best sif india", "sif performance tracker"],
});

const FAQS = [
    {
        question: "What is a Specialised Investment Fund (SIF)?",
        answer:
            "A SIF is a SEBI-regulated investment product that sits between a mutual fund and a portfolio management service. It has a minimum investment of ₹10 lakh per investor across an AMC's SIF strategies, and it can use strategies such as long-short that ordinary mutual funds cannot. It also carries higher risk, including possible loss of capital and limited liquidity.",
    },
    {
        question: "Why do the funds start on the same day by default?",
        answer:
            "SIFs launched at different times, so comparing a fund that has existed for a year with one that is a month old gives a misleading result. By default every line starts on the day the youngest selected fund launched, so the return figures cover the same period. You can switch this off to see each fund over its own period.",
    },
    {
        question: "Why is there no annualised return for some periods?",
        answer:
            "Annualising a return from a few weeks or months makes a small move look huge. Annualised figures are shown only for periods of six months or more. For anything shorter, read the return over the period and the since-inception figure instead.",
    },
    {
        question: "Where do the numbers come from?",
        answer:
            "Fund NAVs come from the public investingtfd/sif-tracker dataset, which describes its sources as AMFI NAV data, and index levels come from public NSE data. Returns are point to point on the Regular Plan, Growth option. Past performance may or may not be sustained in future.",
    },
];

function first(value: string | string[] | undefined): string | undefined {
    return Array.isArray(value) ? value[0] : value;
}

// Turns the address-bar query into a valid starting selection, ignoring anything
// that does not exist in the data (an old shared link may name a removed fund).
function initialSelection(dataset: SifDataset, query: Record<string, string | string[] | undefined>): InitialSelection {
    const known = new Set(dataset.funds.map((f) => f.code));
    const knownIndices = new Set(dataset.indices.map((i) => i.id));

    const requestedFunds = (first(query.f) ?? "").split(",").filter((code, i, all) => known.has(code) && all.indexOf(code) === i).slice(0, MAX_FUNDS);
    // With no usable choice, start from the three funds with the longest track record.
    const funds = requestedFunds.length
        ? requestedFunds
        : [...dataset.funds].sort((a, b) => b.series.length - a.series.length).slice(0, 3).map((f) => f.code);

    const indexParam = first(query.i);
    const indices =
        indexParam === undefined
            ? ["nifty50", "nifty500"].filter((id) => knownIndices.has(id))
            : indexParam.split(",").filter((id, i, all) => knownIndices.has(id) && all.indexOf(id) === i);

    const rangeParam = first(query.r);
    const range: RangeId = RANGES.some((r) => r.id === rangeParam) ? (rangeParam as RangeId) : "6M";

    return { funds, indices, range, align: first(query.a) !== "0" };
}

function formatAsOf(date: string): string {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const [y, m, d] = date.split("-").map(Number);
    return `${d} ${months[m - 1]} ${y}`;
}

export default async function SifComparePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const dataset = await getSifDataset();

    return (
        <>
            <JsonLd
                data={[
                    faqJsonLd(FAQS),
                    breadcrumbJsonLd([
                        { name: "Home", path: "/" },
                        { name: "SIF Tracker", path: "/sif-tracker/compare" },
                        { name: "Compare SIFs", path: "/sif-tracker/compare" },
                    ]),
                ]}
            />
            <div className="min-h-screen bg-[#FFFDF4] pb-20 pt-28 sm:pt-32">
                <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
                    <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-2 text-xs font-semibold text-gray-500">
                        <Link href="/" className="transition-colors hover:text-[#fe9800]">Home</Link>
                        <ChevronRight className="size-3 text-gray-400" />
                        <span>SIF Tracker</span>
                        <ChevronRight className="size-3 text-gray-400" />
                        <span className="font-bold text-gray-900">Compare SIFs</span>
                    </nav>

                    <header className="mb-8 max-w-3xl">
                        <span className="text-xs font-bold uppercase tracking-widest text-[#fe9800]">Solid Wealth Tools</span>
                        <h1 className="mt-1 text-3xl font-black text-[#1a2332] sm:text-4xl">Compare SIFs side by side</h1>
                        <p className="mt-3 text-base leading-relaxed text-gray-600">
                            Pick up to five Specialised Investment Funds and set them against Nifty 50 and Nifty 500. See how ₹100 would have grown in each, and how bumpy the ride was along the way.
                            {dataset && <span className="text-gray-400"> Data to {formatAsOf(dataset.asOf)}.</span>}
                        </p>
                    </header>

                    {dataset ? (
                        <SifCompare dataset={dataset} initial={initialSelection(dataset, await searchParams)} />
                    ) : (
                        <div role="alert" className="rounded-[24px] border border-amber-200 bg-amber-50 p-8 text-center">
                            <p className="font-bold text-amber-900">SIF data is not available right now.</p>
                            <p className="mt-1 text-sm text-amber-800">The NAV source did not respond. Please try again in a few minutes.</p>
                        </div>
                    )}

                    <section className="mt-12 max-w-3xl" aria-label="Frequently asked questions">
                        <h2 className="mb-4 text-xl font-black text-[#1a2332]">Questions about comparing SIFs</h2>
                        <div className="space-y-5">
                            {FAQS.map((faq) => (
                                <div key={faq.question}>
                                    <h3 className="font-bold text-[#1a2332]">{faq.question}</h3>
                                    <p className="mt-1 text-sm leading-relaxed text-gray-600">{faq.answer}</p>
                                </div>
                            ))}
                        </div>
                    </section>

                    <p className="mt-10 max-w-4xl text-xs leading-relaxed text-gray-500">
                        SIFs carry higher risk, including possible loss of capital and limited liquidity; the minimum investment is ₹10 lakh per investor across an AMC&apos;s SIF strategies. Past performance may or may not be sustained in future and is not a guarantee of future returns. Comparing funds by return is for information only and is not a recommendation to invest. Mutual fund investments are subject to market risks, read all scheme related documents carefully.
                    </p>
                </div>
            </div>
        </>
    );
}
