import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Info } from "lucide-react";
import { TopSipRow } from "@/components/sip/top-sip-ui";
import { JsonLd } from "@/components/seo/json-ld";
import { MIN_AUM_CRORE, getTopSipFunds } from "@/lib/top-sip-funds";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
    title: "Top SIP Mutual Funds by Category — 5-Year Returns",
    description:
        "The best-performing mutual funds for a SIP in large cap, flexi cap, mid cap, small cap, ELSS, value and aggressive hybrid, ranked by 5-year return, with AUM, expense ratio and full fund details.",
    path: "/top-sip-funds",
    keywords: ["top sip funds", "best sip mutual funds", "best mutual funds for sip", "top performing mutual funds", "best elss funds", "best small cap funds"],
});

export default async function TopSipFundsPage() {
    const data = await getTopSipFunds();

    return (
        <div className="min-h-screen bg-[#FFFDF7] pb-20 pt-28 sm:pt-36">
            <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Top SIP funds", path: "/top-sip-funds" }])} />
            <div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6 lg:px-8">
                <header className="space-y-4">
                    <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-semibold text-gray-500">
                        <Link href="/" className="hover:text-[#fe9800]">
                            Home
                        </Link>
                        <ChevronRight className="size-3 text-gray-400" />
                        <span className="font-bold text-gray-900">Top SIP funds</span>
                    </nav>
                    <h1 className="font-display text-3xl font-black tracking-tight text-[#1a2332] sm:text-4xl md:text-5xl">Top SIP funds</h1>
                    <p className="max-w-3xl text-base leading-relaxed text-gray-600">
                        The strongest long-run performers in the categories most people choose for a monthly SIP, ranked by 5-year return among funds managing ₹{MIN_AUM_CRORE} crore or more. Open any fund for its full card: NAV, returns across periods, risk ratios and holdings. To compare every fund in a category, use{" "}
                        <Link href="/mutual-funds" className="font-bold text-[#e65100] hover:text-[#fe9800]">
                            MF Research
                        </Link>
                        .
                    </p>
                    {data && (
                        <nav aria-label="Categories" className="flex flex-wrap gap-2 pt-2">
                            {data.groups.map((g) => (
                                <a key={g.id} href={`#${g.id}`} className="rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-bold text-gray-700 hover:border-[#fe9800] hover:text-[#e65100]">
                                    {g.label}
                                </a>
                            ))}
                        </nav>
                    )}
                </header>

                {data ? (
                    data.groups.map((g) => (
                        <section key={g.id} id={g.id} className="scroll-mt-28">
                            <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                                <div>
                                    <h2 className="font-display text-xl font-black text-[#1a2332] sm:text-2xl">{g.label}</h2>
                                    <p className="text-sm text-gray-500">{g.blurb}</p>
                                </div>
                            </div>
                            <ol className="space-y-2">
                                {g.funds.map((f, i) => (
                                    <li key={f.scheme}>
                                        <TopSipRow fund={f} rank={i + 1} />
                                    </li>
                                ))}
                            </ol>
                        </section>
                    ))
                ) : (
                    <p className="rounded-2xl border border-orange-200 bg-orange-50 p-6 text-sm text-gray-700">Fund data could not be loaded right now. Please try again in a few minutes.</p>
                )}

                <aside className="flex gap-3 rounded-2xl border border-gray-200 bg-white p-5 text-xs leading-relaxed text-gray-500">
                    <Info size={16} className="mt-0.5 shrink-0 text-gray-400" />
                    <p>
                        Returns are point-to-point and annualised for periods over a year, Regular Plan, Growth option{data?.asOf ? `, from data uploaded on ${new Date(`${data.asOf}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}` : ""}. A SIP&apos;s own return depends on when each instalment went in, so it will differ from these figures. Past performance may or may not be sustained in future and is not a recommendation. Mutual fund investments are subject to market risks; read all scheme-related documents carefully.
                    </p>
                </aside>
            </div>
        </div>
    );
}
