import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import { IncomePlanner } from "@/components/planner/income-planner";
import { JsonLd } from "@/components/seo/json-ld";
import { PLANNER_TOOLS } from "@/lib/planner-tools";
import { breadcrumbJsonLd, faqJsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
    title: "Income Plan (SWP) & Investor Planner — Solid Wealth",
    description:
        "Plan a monthly income from your investments: how long the money lasts, the most you can withdraw, or the amount you need. Plus SIP, lump sum, goal, SIP vs lump sum, fund vs FD after tax and fund cost tools.",
    path: "/income-plan",
    keywords: ["swp calculator", "income plan calculator", "retirement income planner", "how long will my money last", "sip vs lump sum", "mutual fund vs fd after tax", "expense ratio calculator"],
});

const STEPS = [
    { n: "01", title: "Build up", text: "Invest a lump sum today and, if you like, keep adding a SIP that rises every year. The money grows at the return you set for this phase." },
    { n: "02", title: "Switch to income", text: "Pick when withdrawals start. Many people move part of the money to steadier funds here, so the plan lets you set a different, often lower, return." },
    { n: "03", title: "Withdraw", text: "Take a fixed amount every month, quarter or year, raised each year for rising prices. The rest stays invested and keeps earning until it runs out or the plan ends." },
];

const MODES = [
    { q: "How long will it last?", a: "Enter what you invest and what you withdraw; get the date the money runs out." },
    { q: "How much can I take?", a: "Enter what you invest and how long it must last; get the largest withdrawal." },
    { q: "How much do I need?", a: "Enter the income you want and for how long; get the lump sum to invest today." },
];

const FAQS = [
    {
        question: "What is a systematic withdrawal plan (SWP)?",
        answer:
            "An SWP sells a fixed amount of your mutual fund units at regular intervals and pays the money into your bank account. What is left stays invested. It is a common way to turn savings into a regular income in retirement.",
    },
    {
        question: "Why can the return during withdrawals be different?",
        answer:
            "Once you depend on the money for income, a big fall hurts more, so many investors move part of it to steadier funds when withdrawals begin. Those usually earn less, so the plan lets you set one return for the build-up years and another for the withdrawal years.",
    },
    {
        question: "Why does a 2% change in returns change the answer so much?",
        answer:
            "Withdrawals and returns compound against each other. Lower returns mean selling more units to raise the same income, which leaves fewer units to recover. Over twenty or thirty years that gap grows to many years of income, which is why every tool shows the result at 2% lower and 2% higher returns.",
    },
    {
        question: "Are these figures after tax?",
        answer:
            "The income plan, SIP, lump sum, goal and fund cost tools show figures before tax and exit load. The fund vs FD tool works out tax on both, using the rates you enter. Tax rules change with budgets, so check the current ones before you decide.",
    },
];

export default function IncomePlanPage() {
    return (
        <div className="min-h-screen bg-[#f6f7f9] text-slate-900">
            <JsonLd
                data={[
                    breadcrumbJsonLd([
                        { name: "Home", path: "/" },
                        { name: "Income plan", path: "/income-plan" },
                    ]),
                    faqJsonLd(FAQS),
                    {
                        "@context": "https://schema.org",
                        "@type": "WebApplication",
                        name: "Solid Wealth Income Plan & Investor Planner",
                        applicationCategory: "FinanceApplication",
                        operatingSystem: "Any",
                        offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
                        featureList: PLANNER_TOOLS.map((t) => t.title),
                    },
                ]}
            />

            {/* HERO */}
            <header className="relative overflow-hidden border-b border-slate-200 bg-white pt-24">
                <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(15,23,42,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(15,23,42,0.05)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
                <div aria-hidden className="pointer-events-none absolute -top-56 left-1/2 size-[720px] -translate-x-1/2 rounded-full bg-[#fe9800]/20 blur-[120px]" />

                <div className="relative mx-auto max-w-7xl px-4 pb-14 pt-6 sm:px-6 lg:px-8 lg:pb-20">
                    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-400">
                        <Link href="/" className="hover:text-slate-900">
                            Home
                        </Link>
                        <ChevronRight size={12} />
                        <span className="text-slate-700">Income plan</span>
                    </nav>

                    <div className="mt-10 grid items-end gap-12 lg:grid-cols-12">
                        <div className="lg:col-span-7">
                            <p className="font-mono text-xs uppercase tracking-[0.24em] text-[#c26a00]">Income plan · 7 planning tools</p>
                            <h1 className="font-display mt-5 text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
                                Turn what you have saved into an income{" "}
                                <span className="bg-gradient-to-r from-[#fe9800] to-[#e65100] bg-clip-text text-transparent">that lasts.</span>
                            </h1>
                            <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-500 sm:text-lg">
                                Plan the years you build up and the years you draw down, in one place. See how long your money lasts, test it against weaker
                                and stronger markets, then compare SIP or lump sum, fund or FD, and what costs take.
                            </p>
                            <div className="mt-8 flex flex-wrap gap-3">
                                <a href="#planner" className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-slate-900/15 hover:bg-slate-800">
                                    Start planning <ArrowRight size={16} />
                                </a>
                                <a href="#how-it-works" className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-800 hover:border-slate-400">
                                    How it works
                                </a>
                            </div>
                        </div>

                        <ul className="space-y-2.5 lg:col-span-5">
                            {MODES.map((m, i) => (
                                <li key={m.q} className="flex gap-4 rounded-xl border border-slate-200 bg-white/80 p-4 shadow-sm backdrop-blur">
                                    <span className="font-mono text-sm text-[#fe9800]">{String(i + 1).padStart(2, "0")}</span>
                                    <div>
                                        <p className="font-semibold text-slate-900">{m.q}</p>
                                        <p className="mt-0.5 text-sm leading-relaxed text-slate-500">{m.a}</p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </header>

            {/* PLANNER */}
            <main id="planner" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
                <IncomePlanner />
            </main>

            {/* HOW IT WORKS */}
            <section id="how-it-works" className="scroll-mt-20 border-y border-slate-200 bg-white">
                <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
                    <p className="font-mono text-xs uppercase tracking-[0.24em] text-[#c26a00]">How the income plan works</p>
                    <h2 className="font-display mt-3 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">Two phases, one timeline.</h2>
                    <ol className="relative mt-10 grid gap-6 md:grid-cols-3">
                        <span aria-hidden className="absolute left-0 right-0 top-5 hidden h-px bg-gradient-to-r from-[#fe9800]/60 via-slate-200 to-transparent md:block" />
                        {STEPS.map((s) => (
                            <li key={s.n} className="relative">
                                <span className="relative z-10 flex size-10 items-center justify-center rounded-full border border-[#fe9800]/50 bg-white font-mono text-sm text-[#c26a00]">{s.n}</span>
                                <h3 className="mt-5 text-lg font-semibold">{s.title}</h3>
                                <p className="mt-2 text-sm leading-relaxed text-slate-500">{s.text}</p>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>

            {/* FAQ + NEXT STEPS */}
            <section>
                <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8">
                    <div className="lg:col-span-7">
                        <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Questions people ask</h2>
                        <div className="mt-6 divide-y divide-slate-200 border-y border-slate-200">
                            {FAQS.map((f) => (
                                <details key={f.question} className="group py-4">
                                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-slate-900 [&::-webkit-details-marker]:hidden">
                                        {f.question}
                                        <span aria-hidden className="font-mono text-lg text-[#fe9800] transition-transform group-open:rotate-45">+</span>
                                    </summary>
                                    <p className="mt-3 text-sm leading-relaxed text-slate-500">{f.answer}</p>
                                </details>
                            ))}
                        </div>
                    </div>

                    <aside className="space-y-3 lg:col-span-5">
                        <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Keep going</h2>
                        {[
                            { href: "/blog/swp-how-long-will-retirement-money-last", k: "Read", t: "SWP: how long will your retirement money last?" },
                            { href: "/sif-tracker/compare", k: "Compare", t: "SIFs against the Nifty, with live NAVs" },
                            { href: "/calculators", k: "More", t: "All calculators: EMI, FD, PPF, retirement and more" },
                            { href: "/#contact", k: "Talk", t: "Speak to a Solid Wealth advisor about your plan" },
                        ].map((l) => (
                            <Link key={l.href} href={l.href} className="group flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-colors hover:border-[#fe9800]">
                                <span className="w-16 shrink-0 font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">{l.k}</span>
                                <span className="flex-1 text-sm font-medium text-slate-700 group-hover:text-slate-900">{l.t}</span>
                                <ArrowRight size={16} className="text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#fe9800]" />
                            </Link>
                        ))}
                    </aside>
                </div>
            </section>
        </div>
    );
}
