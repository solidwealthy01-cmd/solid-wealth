import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ChevronRight, Download, FileText, Info, Landmark, Users } from "lucide-react";
import { BoardBadge, IpoCard, StatusBadge, longDate, minInvestment, priceBand, rupees, timesText, whenText } from "@/components/ipo/ipo-ui";
import { JsonLd } from "@/components/seo/json-ld";
import { findIpo, getIpoListsWithDetail, todayInIndia, type IpoDetail } from "@/lib/ipo-data";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const revalidate = 300;

interface IpoPageProps {
    params: Promise<{ symbol: string }>;
}

export async function generateMetadata({ params }: IpoPageProps): Promise<Metadata> {
    const { symbol } = await params;
    const { detail } = await findIpo(decodeURIComponent(symbol));
    if (!detail) return { title: "IPO not found", robots: { index: false } };
    return pageMetadata({
        title: `${detail.name} IPO — Price Band, Lot Size, Subscription`,
        description: `${detail.name} IPO (${detail.board}): price band ${priceBand(detail)}, lot size ${detail.lotSize ?? "–"} shares, bidding ${longDate(detail.openDate)} to ${longDate(detail.closeDate)}, with subscription by investor category.`,
        path: `/ipo/${encodeURIComponent(detail.symbol)}`,
        keywords: [`${detail.name} ipo`, `${detail.symbol} ipo`, `${detail.name} ipo subscription`, `${detail.name} ipo lot size`, "ipo price band"],
    });
}

function Fact({ label, value, sub }: { label: string; value: string; sub?: string }) {
    return (
        <div className="rounded-xl border border-gray-200 bg-white p-4">
            <dt className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">{label}</dt>
            <dd className="mt-1 text-lg font-black tabular-nums text-[#1a2332]">{value}</dd>
            {sub && <dd className="mt-0.5 text-xs text-gray-500">{sub}</dd>}
        </div>
    );
}

function Card({ title, icon, children }: { title: string; icon?: React.ReactNode; children: React.ReactNode }) {
    return (
        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-2xs sm:p-6">
            <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-black text-[#1a2332]">
                {icon && <span className="text-[#fe9800]">{icon}</span>}
                {title}
            </h2>
            {children}
        </section>
    );
}

function maxRetailLots(detail: IpoDetail): number | null {
    const cap = detail.maxRetailAmount ? Number(detail.maxRetailAmount.replace(/[^\d]/g, "")) : NaN;
    const perLot = minInvestment(detail, detail);
    return Number.isFinite(cap) && cap > 0 && perLot ? Math.floor(cap / perLot) : null;
}

function Subscription({ detail }: { detail: IpoDetail }) {
    const rows = detail.subscription;
    const showTimes = rows.some((r) => r.times !== null);
    const showApps = rows.some((r) => r.applications !== null);
    const maxTimes = Math.max(1, ...rows.filter((r) => r.level === 0 && r.times !== null).map((r) => r.times!));
    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left text-sm">
                <thead>
                    <tr className="border-b border-gray-200 text-[11px] font-bold uppercase text-gray-500">
                        <th className="py-2 pr-3">Category</th>
                        {showTimes && <th className="w-[38%] py-2 pr-3">Subscribed</th>}
                        <th className="py-2 pr-3 text-right">Shares bid</th>
                        {showApps && <th className="py-2 text-right">Applications</th>}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((r, i) => (
                        <tr key={i} className={cn("border-b border-gray-100", r.level === 1 && "text-gray-500")}>
                            <td className={cn("py-2.5 pr-3", r.level === 0 ? "font-semibold text-[#1a2332]" : "pl-4 text-xs")}>{r.category}</td>
                            {showTimes && (
                                <td className="py-2.5 pr-3">
                                    {r.times !== null && (
                                        <div className="flex items-center gap-2">
                                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
                                                <div className={cn("h-full rounded-full", r.times >= 1 ? "bg-emerald-500" : "bg-[#fe9800]")} style={{ width: `${Math.min(100, (r.times / maxTimes) * 100)}%` }} />
                                            </div>
                                            <span className="w-16 text-right font-bold tabular-nums text-[#1a2332]">{timesText(r.times)}</span>
                                        </div>
                                    )}
                                </td>
                            )}
                            <td className="py-2.5 pr-3 text-right tabular-nums">{r.sharesBid !== null ? r.sharesBid.toLocaleString("en-IN") : "–"}</td>
                            {showApps && <td className="py-2.5 text-right tabular-nums">{r.applications !== null ? r.applications.toLocaleString("en-IN") : "–"}</td>}
                        </tr>
                    ))}
                    {detail.total && (
                        <tr className="bg-[#0f172a] text-white">
                            <td className="py-2.5 pl-3 pr-3 font-bold">Total</td>
                            {showTimes && <td className="py-2.5 pr-3 text-right font-black tabular-nums">{timesText(detail.total.times)}</td>}
                            <td className="py-2.5 pr-3 text-right font-bold tabular-nums">{detail.total.sharesBid?.toLocaleString("en-IN") ?? "–"}</td>
                            {showApps && <td className="py-2.5 pr-3 text-right font-bold tabular-nums">{detail.total.applications?.toLocaleString("en-IN") ?? "–"}</td>}
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}

export default async function IpoDetailPage({ params }: IpoPageProps) {
    const { symbol } = await params;
    const { detail } = await findIpo(decodeURIComponent(symbol));
    if (!detail) notFound();

    const today = todayInIndia();
    const lists = await getIpoListsWithDetail();
    const others = lists ? [...lists.open, ...lists.upcoming].filter((i) => i.symbol !== detail.symbol).slice(0, 3) : [];
    const min = minInvestment(detail, detail);
    const lots = maxRetailLots(detail);
    const upiDate = detail.upiCutoff?.match(/\d{1,2}-[A-Za-z]{3}-\d{4}/)?.[0] ?? null;

    const timeline = [
        { label: "Bidding opens", date: longDate(detail.openDate), done: !!detail.openDate && detail.openDate <= today },
        { label: "Bidding closes", date: longDate(detail.closeDate), done: !!detail.closeDate && detail.closeDate < today },
        { label: "UPI mandate cut-off", date: upiDate ? `${upiDate.replace(/-/g, " ")}, 5 pm` : "Last bidding day, 5 pm", done: !!detail.closeDate && detail.closeDate < today },
        { label: "Listing", date: detail.listingDate ? longDate(detail.listingDate) : "To be announced", done: !!detail.listingDate && detail.listingDate <= today },
    ];

    return (
        <div className="min-h-screen bg-[#FFFDF7] pb-20 pt-28 sm:pt-36">
            <JsonLd
                data={breadcrumbJsonLd([
                    { name: "Home", path: "/" },
                    { name: "IPOs", path: "/ipo" },
                    { name: `${detail.name} IPO`, path: `/ipo/${encodeURIComponent(detail.symbol)}` },
                ])}
            />
            <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
                <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-semibold text-gray-500">
                    <Link href="/" className="hover:text-[#fe9800]">
                        Home
                    </Link>
                    <ChevronRight className="size-3 text-gray-400" />
                    <Link href="/ipo" className="hover:text-[#fe9800]">
                        IPOs
                    </Link>
                    <ChevronRight className="size-3 text-gray-400" />
                    <span className="truncate font-bold text-gray-900">{detail.name}</span>
                </nav>

                <header className="flex flex-wrap items-end justify-between gap-6 rounded-3xl border border-gray-200 bg-white p-6 shadow-xs sm:p-8">
                    <div className="max-w-3xl">
                        <div className="mb-3 flex flex-wrap items-center gap-2">
                            <StatusBadge status={detail.status} />
                            <BoardBadge board={detail.board} />
                            <span className="text-xs font-bold uppercase tracking-wider text-gray-400">NSE: {detail.symbol}</span>
                        </div>
                        <h1 className="font-display text-3xl font-black tracking-tight text-[#1a2332] sm:text-4xl">{detail.name} IPO</h1>
                        <p className="mt-2 text-sm font-semibold text-gray-500">
                            {whenText(detail, today)} · {detail.bookType ?? "Public issue"}
                            {detail.issueType ? ` · ${detail.issueType}` : ""}
                        </p>
                    </div>
                    <div className="text-right">
                        <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">{detail.issuePrice ? "Issue price" : "Price band"}</p>
                        <p className="font-display text-3xl font-black tabular-nums text-[#e65100]">{priceBand(detail)}</p>
                        <p className="text-xs text-gray-500">per share</p>
                    </div>
                </header>

                <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <Fact label="Lot size" value={detail.lotSize ? `${detail.lotSize.toLocaleString("en-IN")} shares` : "–"} sub="Bids in multiples of this" />
                    <Fact label="Minimum investment" value={min ? rupees(min) : "–"} sub="One lot at the top of the band" />
                    <Fact label={detail.board === "SME" ? "Face value" : "Max. for retail"} value={detail.board === "SME" ? (detail.faceValue ?? "–") : lots ? `${lots} lots` : (detail.maxRetailAmount ?? "–")} sub={detail.board === "SME" ? undefined : detail.maxRetailAmount ? `Up to ${detail.maxRetailAmount}` : undefined} />
                    <Fact label="Subscribed" value={!detail.total ? "Not yet" : detail.total.times === null ? "Not published" : timesText(detail.total.times)} sub={detail.total?.applications ? `${detail.total.applications.toLocaleString("en-IN")} applications` : detail.status === "upcoming" ? "Opens " + longDate(detail.openDate) : undefined} />
                </dl>

                <div className="grid items-start gap-8 lg:grid-cols-12">
                    <div className="min-w-0 space-y-6 lg:col-span-8">
                        <Card title="Timeline" icon={<ArrowRight size={18} />}>
                            <ol className="grid gap-4 sm:grid-cols-4">
                                {timeline.map((t, i) => (
                                    <li key={t.label} className="relative">
                                        <span className={cn("flex size-8 items-center justify-center rounded-full border-2 text-xs font-black", t.done ? "border-[#fe9800] bg-[#fe9800] text-white" : "border-gray-300 bg-white text-gray-400")}>{i + 1}</span>
                                        <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-gray-400">{t.label}</p>
                                        <p className="text-sm font-bold text-[#1a2332]">{t.date}</p>
                                    </li>
                                ))}
                            </ol>
                        </Card>

                        <Card title="Subscription by category" icon={<Users size={18} />}>
                            {detail.subscription.length && detail.total ? (
                                <>
                                    <Subscription detail={detail} />
                                    <p className="mt-3 text-xs text-gray-500">
                                        {detail.board === "SME"
                                            ? "For SME issues NSE publishes shares bid and applications by category."
                                            : "Times subscribed = shares bid ÷ shares reserved for that category. Anchor investors are not included."}{" "}
                                        Figures are NSE&apos;s and update during bidding.
                                    </p>
                                </>
                            ) : (
                                <p className="text-sm text-gray-500">Subscription figures appear here once bidding opens{detail.openDate ? ` on ${longDate(detail.openDate)}` : ""}.</p>
                            )}
                        </Card>

                        <Card title="About the issue" icon={<Landmark size={18} />}>
                            <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
                                {[
                                    ["Issue size", detail.issueSize],
                                    ["Issue type", detail.bookType],
                                    ["Face value", detail.faceValue],
                                    ["Tick size", detail.tickSize],
                                    ["Employee discount", detail.employeeDiscount],
                                    ["Bidding hours", detail.timings],
                                    ["Lead managers", detail.leadManagers],
                                    ["Sponsor bank", detail.sponsorBank],
                                ]
                                    .filter(([, v]) => v)
                                    .map(([k, v]) => (
                                        <div key={k} className={k === "Issue size" ? "sm:col-span-2" : undefined}>
                                            <dt className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">{k}</dt>
                                            <dd className="mt-0.5 leading-relaxed text-gray-700">{v}</dd>
                                        </div>
                                    ))}
                            </dl>
                        </Card>

                        <Card title="Registrar" icon={<Info size={18} />}>
                            <p className="text-sm leading-relaxed text-gray-700">
                                <strong className="text-[#1a2332]">{detail.registrar.name ?? "–"}</strong>
                                {detail.registrar.address && <span className="block text-gray-500">{detail.registrar.address}</span>}
                                {detail.registrar.contact && <span className="mt-1 block">{detail.registrar.contact}</span>}
                            </p>
                            <p className="mt-3 text-xs text-gray-500">The registrar handles allotment. After the issue closes, check your allotment status on the registrar&apos;s website with your PAN.</p>
                        </Card>
                    </div>

                    <aside className="min-w-0 space-y-6 lg:sticky lg:top-24 lg:col-span-4">
                        {detail.documents.length > 0 && (
                            <Card title="Documents" icon={<FileText size={18} />}>
                                <ul className="space-y-2">
                                    {detail.documents.map((d) => (
                                        <li key={d.url}>
                                            <a href={d.url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 px-3 py-2.5 text-sm font-semibold text-gray-700 hover:border-[#fe9800] hover:text-[#e65100]">
                                                <span>{d.label}</span>
                                                <Download size={15} className="shrink-0 text-gray-400" />
                                            </a>
                                        </li>
                                    ))}
                                </ul>
                                <p className="mt-3 text-[11px] text-gray-400">ZIP files on NSE&apos;s website. Read the red herring prospectus before you apply.</p>
                            </Card>
                        )}

                        <div className="rounded-2xl bg-[#0f172a] p-6 text-white">
                            <p className="font-display text-lg font-black">Thinking of applying?</p>
                            <p className="mt-1.5 text-sm text-slate-300">Talk to a Solid Wealth advisor about whether this IPO fits your portfolio and how to apply.</p>
                            <Link href="/#contact" className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#fe9800] px-5 py-2.5 text-xs font-black uppercase tracking-wider text-white hover:bg-[#e58900]">
                                Talk to us <ArrowRight size={14} />
                            </Link>
                        </div>
                    </aside>
                </div>

                {others.length > 0 && (
                    <section>
                        <div className="mb-4 flex items-end justify-between">
                            <h2 className="font-display text-xl font-black text-[#1a2332]">Other IPOs open and coming up</h2>
                            <Link href="/ipo" className="text-sm font-bold text-[#e65100] hover:text-[#fe9800]">
                                All IPOs →
                            </Link>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {others.map((ipo) => (
                                <IpoCard key={ipo.symbol} ipo={ipo} detail={lists?.details[ipo.symbol]} today={today} />
                            ))}
                        </div>
                    </section>
                )}

                <p className="text-xs leading-relaxed text-gray-500">
                    Data from NSE&apos;s public IPO pages, last fetched {new Date(detail.fetchedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} IST. This page is information, not a recommendation to apply. Investments in securities are subject to market risks; read the offer documents carefully before investing.
                </p>
            </div>
        </div>
    );
}
