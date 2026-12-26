// Research posts with live charts and worked illustrations.
//
// The figures in these posts are never typed in: each chart is a block (see
// blog-blocks.ts) that the page works out from the live SIF NAV data or from
// the same engines as the calculators. The text avoids quoting numbers that
// would go stale as the data refreshes.

import type { BlogArticle } from "@/lib/blog-data";

const AUTHOR = { name: "Solid Wealth Research Desk", role: "Research Team", avatar: "/logo.png" };
const DATE = { date: "26 December 2026", publishedAt: "2026-12-26" };

const SIF_SOURCES = [
    "SEBI, framework for Specialized Investment Funds (SIFs), circular issued February 2025.",
    "SIF NAVs: AMFI-published NAVs as collected in the public investingtfd/sif-tracker dataset (Regular Plan, Growth option).",
    "Index levels: NSE Indices (Nifty 50, Nifty 500), price indices.",
];

const CALC_SOURCE = "Illustrations: Solid Wealth calculators. Returns are compounded monthly at the equivalent of the stated yearly rate; SIPs are invested at the start of each month.";

export const RESEARCH_POSTS: BlogArticle[] = [
    {
        id: "sifs-vs-nifty-since-launch",
        title: "SIFs vs the Nifty: How the First Specialised Investment Funds Have Done Since Launch",
        summary:
            "India's first Specialised Investment Funds have been running for a little over a year. A live look at how the longest-running ones have moved against the Nifty, how bumpy the ride has been, and what to keep in mind before reading too much into it.",
        ...DATE,
        readTime: "7 min read",
        category: "Mutual Funds",
        categorySlug: "mutual-funds",
        image: "/blog/sif-vs-nifty.svg",
        author: AUTHOR,
        tags: ["SIF", "Specialised Investment Fund", "Long-Short", "Nifty 50", "Research"],
        content: [
            {
                heading: "Why look at SIFs now",
                body: [
                    "Specialised Investment Funds (SIFs) sit between mutual funds and portfolio management services. They are run by mutual fund houses under SEBI's rules, but they may use strategies a regular mutual fund cannot, most notably taking limited short positions through derivatives.",
                    "The first SIFs started publishing daily NAVs in late 2025. That is still a short record, but it is long enough to see how differently the strategies behave when markets rise and fall. The figures below update as new NAVs come in.",
                ],
                blocks: [{ type: "sif-overview" }],
            },
            {
                heading: "Growth of ₹100: the longest-running SIFs against the Nifty",
                body: [
                    "The chart starts every line at 100 on the same day, the launch date of the youngest fund in the chart, so each one covers exactly the same stretch of market. The dotted lines are the Nifty 50 and Nifty 500.",
                    "Two points matter when reading it. The indices here are price indices, so they leave out dividends, while fund NAVs include them; that flatters the funds slightly. And a young fund's since-launch figure can be moved a long way by a handful of days, so check the daily path, not just the end point.",
                ],
                blocks: [{ type: "sif-growth", title: "Growth of ₹100 since the youngest fund shown launched", funds: ["longest:3"], indices: ["nifty50", "nifty500"], range: "SI" }],
            },
            {
                heading: "Month by month",
                body: [
                    "A single since-launch number hides the route. Monthly returns show how often a fund has had a losing month and how deep those months went, which is closer to what it feels like to hold it.",
                ],
                blocks: [{ type: "sif-monthly", title: "Monthly returns", fund: "longest" }],
            },
            {
                heading: "Risk, in numbers",
                body: [
                    "Long-short strategies are meant to soften falls, not to remove them. The largest fall from a peak and the worst single day are the two figures to look at first; they show what an investor would have had to sit through.",
                ],
                blocks: [{ type: "sif-risk", title: "Risk since launch", fund: "longest" }],
            },
            {
                heading: "How the hybrid long-short funds compare",
                body: [
                    "Hybrid long-short is one of the two most common SIF strategies. Ranking its funds by three-month return puts them on the same footing; since-launch returns cover different lengths of time and should not be compared directly.",
                ],
                blocks: [{ type: "sif-peers", title: "Hybrid Long-Short SIFs, ranked by 3-month return", strategy: "Hybrid Long-Short" }],
            },
            {
                heading: "What we keep in mind",
                body: [],
                blocks: [
                    {
                        type: "checklist",
                        title: "Before reading too much into early numbers",
                        items: [
                            "About a year of history covers one market mood. A strategy built to protect in falls can lag in a strong rally, and the reverse.",
                            "The minimum investment is ₹10 lakh across a fund house's SIFs, so a SIF should be a part of a portfolio, not the whole of it.",
                            "Some SIFs allow redemptions only on set days or with notice. Check the scheme's redemption terms before you invest.",
                            "Compare a SIF with the benchmark named in its documents and with funds following the same strategy, not with the best performer across all SIFs.",
                        ],
                    },
                    { type: "callout", title: "Compare any SIF yourself", text: "Pick up to five SIFs and set them against the Nifty over 1 month to since launch.", href: "/sif-tracker/compare", cta: "Open the SIF tracker" },
                ],
            },
        ],
        faqs: [
            { question: "Are these returns after costs?", answer: "Yes. NAVs are published after the fund's expenses, so returns worked out from NAVs are after costs. The figures use the Regular Plan, Growth option." },
            { question: "Why is the start date not the launch date of every fund?", answer: "To compare like with like, every line starts on the day the youngest fund in the chart launched. The tracker lets you switch this off and use each fund's own launch date." },
            { question: "Is a SIF a mutual fund?", answer: "SIFs are offered by mutual fund houses under SEBI's mutual fund regulations, but they are a separate product with their own branding, a ₹10 lakh minimum investment and wider freedom in strategy, including limited short positions." },
        ],
        sources: SIF_SOURCES,
        relatedPostIds: ["sif-strategies-explained", "top-equity-mutual-funds-2026"],
    },
    {
        id: "sif-strategies-explained",
        title: "SIF Strategies Explained: What Each of SEBI's Seven Strategies Can and Cannot Do",
        summary:
            "Equity long-short, ex-top 100, sector rotation, hybrid and asset allocator: SEBI allows seven SIF strategies in three groups. What each one is allowed to hold, how many funds follow it today, and the rules every SIF shares.",
        ...DATE,
        readTime: "8 min read",
        category: "Mutual Funds",
        categorySlug: "mutual-funds",
        image: "/blog/sif-strategies.svg",
        author: AUTHOR,
        tags: ["SIF", "Specialised Investment Fund", "SEBI", "Long-Short", "Asset Allocation"],
        content: [
            {
                heading: "The rules every SIF shares",
                body: [
                    "SEBI set up the Specialised Investment Fund framework in February 2025 to give investors a regulated route to strategies that sit between a mutual fund and a portfolio management service. A fund house needs to meet SEBI's eligibility conditions before it can launch one, and its SIFs carry their own brand name, separate from its mutual funds.",
                ],
                bullets: [
                    "Minimum investment of ₹10 lakh per investor, counted across all the SIF strategies of one fund house. Accredited investors are exempt.",
                    "Short positions through derivatives, without a matching holding, are capped at 25% of the fund's net assets.",
                    "Risk is shown on a band from 1 (lowest) to 5 (highest) rather than the mutual fund riskometer.",
                    "A SIF may offer redemptions less often than daily, with a notice period, as set out in its documents.",
                ],
            },
            {
                heading: "Seven strategies in three groups",
                body: [
                    "Each strategy sets a floor on what the fund must mainly hold, and leaves room on top for short positions and other assets. In brief, as we read the framework:",
                ],
                blocks: [
                    {
                        type: "table",
                        title: "SIF strategies under SEBI's framework",
                        headers: ["Strategy", "Group", "What it mainly holds"],
                        rows: [
                            ["Equity Long-Short", "Equity", "At least 80% in equity, with short positions on top"],
                            ["Equity Ex-Top 100 Long-Short", "Equity", "At least 65% in companies outside the 100 largest"],
                            ["Sector Rotation Long-Short", "Equity", "At least 80% in up to four sectors, moved as views change"],
                            ["Debt Long-Short", "Debt", "Bonds across durations, with limited short positions through debt derivatives"],
                            ["Sectoral Debt Long-Short", "Debt", "Bonds of chosen sectors, with limited short positions"],
                            ["Active Asset Allocator Long-Short", "Hybrid", "Equity, debt, REITs, InvITs and commodity derivatives, mixed actively"],
                            ["Hybrid Long-Short", "Hybrid", "At least 25% each in equity and debt, with limited short positions"],
                        ],
                        note: "Summary for orientation only. Each scheme's documents set out its exact limits; check them and SEBI's latest circulars before investing.",
                    },
                ],
            },
            {
                heading: "Which strategies fund houses have chosen so far",
                body: [
                    "Fund houses have so far gathered around a few of the seven strategies. The chart counts every SIF that publishes a daily NAV, by strategy; strategies with no funds yet do not appear.",
                ],
                blocks: [{ type: "sif-strategies", title: "SIFs by strategy" }],
            },
            {
                heading: "How to tell them apart in practice",
                body: [
                    "The strategy name tells you the floor, not the fund's behaviour. Two equity long-short funds can differ a great deal in how much they short and how they use the room above the floor.",
                ],
                blocks: [
                    {
                        type: "checklist",
                        title: "Questions to ask of any SIF",
                        items: [
                            "How much of the fund is net long equity on a typical day, and how far can that move?",
                            "What does it short: index futures as a hedge, or single stocks as a view?",
                            "How often can you redeem, and what notice is needed?",
                            "What is the stated benchmark, and how has the fund done against it, not against the market's best performer?",
                        ],
                    },
                    { type: "callout", title: "See how each strategy has behaved", text: "Compare SIFs from different strategies against the Nifty in the live tracker.", href: "/sif-tracker/compare", cta: "Compare SIFs" },
                ],
            },
        ],
        faqs: [
            { question: "Can I invest less than ₹10 lakh in a SIF?", answer: "Not unless you are an accredited investor. The ₹10 lakh minimum applies per investor across all of one fund house's SIF strategies, so ₹10 lakh can be split between strategies of the same house." },
            { question: "Are SIFs riskier than mutual funds?", answer: "Not necessarily; it depends on the strategy. A hybrid long-short SIF may swing less than an equity mutual fund, while a sector rotation SIF can swing more. Check the risk band and the scheme's documents." },
        ],
        sources: SIF_SOURCES,
        relatedPostIds: ["sifs-vs-nifty-since-launch", "top-equity-mutual-funds-2026"],
    },
    {
        id: "swp-how-long-will-retirement-money-last",
        title: "SWP: How Long Will Your Retirement Money Last?",
        summary:
            "A systematic withdrawal plan turns a lump sum into a monthly income. A worked example of how long the money lasts, why the return during withdrawals matters as much as the one before, and how a 2% swing in returns changes the answer by years.",
        ...DATE,
        readTime: "6 min read",
        category: "SIP & Wealth",
        categorySlug: "sip-wealth",
        image: "/blog/swp-income.svg",
        author: AUTHOR,
        tags: ["SWP", "Retirement", "Income Plan", "Calculators", "Personal Finance"],
        content: [
            {
                heading: "What an SWP does",
                body: [
                    "A systematic withdrawal plan (SWP) sells a fixed amount of your mutual fund units every month and pays the money to your bank account. What is left stays invested and keeps earning. The question is always the same: how long can the withdrawals run before the money is gone?",
                    "The answer depends on four things: how much you start with, how much you take out, how fast you raise the withdrawal for inflation, and what the money earns along the way.",
                ],
            },
            {
                heading: "A worked example",
                body: [
                    "Say you invest ₹40 lakh today, leave it to grow for five years, and then start taking ₹35,000 a month, raised by 5% every year to keep up with rising costs. We assume 11% a year while the money grows and a more cautious 8% once withdrawals begin, when most people move part of the money to less volatile funds.",
                ],
                blocks: [{ type: "calc-swp", title: "Balance of an SWP over time", lump: 4000000, deferYears: 5, buildReturn: 11, incomeReturn: 8, withdrawal: 35000, stepPct: 5 }],
            },
            {
                heading: "Why a 2% swing changes the answer by years",
                body: [
                    "The tiles above show what happens if returns come in two percentage points lower or higher than assumed, in both phases. The gap is wide because withdrawals and returns compound against each other: lower returns mean selling more units to raise the same income, which leaves fewer units to recover.",
                    "This is also why the order of returns matters in retirement. A bad market in the first few years of withdrawals hurts far more than the same fall twenty years in.",
                ],
            },
            {
                heading: "What we keep in mind",
                body: [],
                blocks: [
                    {
                        type: "checklist",
                        title: "Planning an SWP",
                        items: [
                            "Keep one to two years of withdrawals in a liquid or short-duration fund, so a market fall does not force you to sell equity at a low.",
                            "Raise the withdrawal for inflation in your plan, even if you do not need to in year one.",
                            "Each withdrawal is partly a return of your own money and partly a gain; only the gain is taxed, at the rates for the fund type and holding period.",
                            "Review the plan every year. If markets have done badly, a small cut in withdrawals early on extends the plan a long way.",
                        ],
                    },
                    { type: "callout", title: "Try it with your own numbers", text: "The Income Plan works out how long your money lasts, the most you can withdraw, or the lump sum you need.", href: "/income-plan", cta: "Open the calculator" },
                ],
            },
        ],
        faqs: [
            { question: "Is an SWP better than a fixed deposit for monthly income?", answer: "It can be more tax-efficient, because only the gain in each withdrawal is taxed, and the money can earn more than an FD. But the income is not guaranteed: if returns are poor, the money runs out sooner." },
            { question: "What withdrawal rate is safe?", answer: "There is no single safe rate. The calculator's 'most I can withdraw' mode works out the highest withdrawal that lasts a chosen number of years at your assumed return; testing it with lower returns gives a margin of safety." },
        ],
        sources: [CALC_SOURCE],
        relatedPostIds: ["sip-vs-lump-sum-order-of-returns", "mutual-fund-vs-fd-after-tax"],
    },
    {
        id: "sip-vs-lump-sum-order-of-returns",
        title: "SIP or Lump Sum? Why the Year a Market Fall Comes In Matters More Than You Think",
        summary:
            "With the same money and the same average return, a SIP and a lump sum can end years apart. Worked examples of how the timing of a 25% fall changes the winner, and why the lump sum usually wins over long periods anyway.",
        ...DATE,
        readTime: "6 min read",
        category: "SIP & Wealth",
        categorySlug: "sip-wealth",
        image: "/blog/sip-vs-lump-order.svg",
        author: AUTHOR,
        tags: ["SIP", "Lump Sum", "Market Timing", "Calculators", "Personal Finance"],
        content: [
            {
                heading: "The same money, two ways",
                body: [
                    "Suppose you have ₹7.2 lakh to invest. You can put it all in today, or invest ₹20,000 a month for three years. If the market rose at a steady 11% a year, the answer would be simple: the lump sum wins, because all of it is invested for longer.",
                    "Markets do not rise steadily. So we kept the average return fixed at 11% a year and moved a single 25% fall to different years, adjusting the other years so the overall return stays the same.",
                ],
                blocks: [{ type: "calc-sip-vs-lump", title: "₹20,000 a month vs a lump sum, over 3 years", monthly: 20000, years: 3, returnPct: 11 }],
            },
            {
                heading: "When the fall comes early, the SIP can win",
                body: [
                    "A fall in the first year hurts the lump sum, which is fully invested when it happens. The SIP has invested only a little by then, and keeps buying at lower prices through the dip. Over a short period that can be enough for the SIP to come out ahead.",
                    "A fall in the last year is the opposite: the SIP is nearly fully invested when it hits, but has missed the earlier gains on money that was still waiting.",
                ],
            },
            {
                heading: "Over ten years, the lump sum usually wins anyway",
                body: [
                    "Stretch the same comparison to ten years and the lump sum's head start dominates. Even with a 25% fall in year one, money invested on day one has more time to recover and compound than money that trickles in.",
                ],
                blocks: [{ type: "calc-sip-vs-lump", title: "The same test over 10 years", monthly: 20000, years: 10, returnPct: 11, tableOnly: true }],
            },
            {
                heading: "What we keep in mind",
                body: [],
                blocks: [
                    {
                        type: "checklist",
                        title: "Choosing between them",
                        items: [
                            "If the money comes from your salary each month, a SIP is not a choice: it is how you invest. The lump sum question only arises when you already hold the cash.",
                            "If you hold a lump sum but worry about investing it just before a fall, a systematic transfer plan from a liquid fund spreads it over six to twelve months.",
                            "Nobody knows which path the market will take. The point of the comparison is the range of outcomes, not a forecast.",
                        ],
                    },
                    { type: "callout", title: "Run your own comparison", text: "Change the amount, years and market path in the SIP vs lump sum tool.", href: "/income-plan#sip-vs-lump", cta: "Open the planner" },
                ],
            },
        ],
        faqs: [
            { question: "Does a SIP reduce risk?", answer: "It reduces the risk of investing everything just before a fall, because the money goes in over time. It does not reduce the risk of the fund itself, and over long periods it usually ends with less than a lump sum invested on day one." },
        ],
        sources: [CALC_SOURCE, "Market paths: each path keeps the overall return over the period at the stated yearly rate, with one year's return replaced by a 25% fall and the other years adjusted equally."],
        relatedPostIds: ["sip-vs-lumpsum-wealth-guide", "swp-how-long-will-retirement-money-last"],
    },
    {
        id: "mutual-fund-vs-fd-after-tax",
        title: "Mutual Fund vs Fixed Deposit: What You Actually Keep After Tax",
        summary:
            "An FD's interest is taxed every year at your slab rate; an equity fund's gain is taxed once, when you sell, at a lower rate above an exemption. A worked example of what that difference does over ten years, and the fund return needed just to match the FD.",
        ...DATE,
        readTime: "6 min read",
        category: "Mutual Funds",
        categorySlug: "mutual-funds",
        image: "/blog/fund-vs-fd-tax.svg",
        author: AUTHOR,
        tags: ["Fixed Deposit", "Mutual Funds", "Tax", "LTCG", "Calculators"],
        content: [
            {
                heading: "Two ways of being taxed",
                body: [
                    "FD interest is added to your income and taxed at your slab rate every year, whether or not you withdraw it. For someone in the 30% slab, that takes close to a third of every year's interest before it can compound.",
                    "Gains on an equity mutual fund held for more than a year are taxed only when you sell. Under the rules announced in July 2024, long-term gains above ₹1.25 lakh in a year are taxed at 12.5%, plus cess. Until then, the whole amount keeps compounding.",
                ],
            },
            {
                heading: "₹10 lakh for ten years",
                body: [
                    "Here we compare ₹10 lakh in a 7% FD with ₹10 lakh in an equity fund earning an assumed 11% a year, for an investor in the 30% slab. The fund line shows what you would keep if you sold in that year, after tax.",
                ],
                blocks: [
                    {
                        type: "calc-fund-vs-fd",
                        title: "What you keep after tax: equity fund vs FD",
                        amount: 1000000,
                        years: 10,
                        fundReturnPct: 11,
                        fdRatePct: 7,
                        slabPct: 30,
                        ltcgPct: 12.5,
                        ltcgExemption: 125000,
                        cessPct: 4,
                        inflationPct: 5,
                    },
                ],
            },
            {
                heading: "The break-even return",
                body: [
                    "The last tile is the one to remember: the yearly return the fund needs just to end level with the FD after tax. Anything above it is the reward for taking equity risk; the FD's return is fixed, the fund's is not.",
                    "The comparison is not about which is better. An FD is the right home for money you need on a fixed date; an equity fund suits money you can leave for years and that can ride out falls.",
                ],
            },
            {
                heading: "What we keep in mind",
                body: [],
                blocks: [
                    {
                        type: "checklist",
                        title: "Before you switch",
                        items: [
                            "Debt mutual funds bought after 1 April 2023 are taxed at your slab rate, like an FD, so this tax advantage applies to equity funds.",
                            "Senior citizens, and anyone in a lower slab, keep more of their FD interest; rerun the comparison at your own slab.",
                            "Tax rules change with budgets. Check the current rates before deciding.",
                        ],
                    },
                    { type: "callout", title: "Try it at your own slab", text: "The Fund vs FD tool lets you change the slab, the rates and the tax rules.", href: "/income-plan#fund-vs-fd", cta: "Open the planner" },
                ],
            },
        ],
        faqs: [
            { question: "Is the 12.5% rate the final word?", answer: "It is the rate announced in the July 2024 budget for long-term gains on equity funds, above a yearly exemption of ₹1.25 lakh, plus 4% cess. Rates and exemptions can change in any budget, so check the current rules." },
        ],
        sources: [CALC_SOURCE, "Tax assumptions: Union Budget, July 2024 (equity long-term gains at 12.5% above ₹1.25 lakh a year; 4% health and education cess). FD interest taxed yearly at the slab rate plus cess."],
        relatedPostIds: ["how-corporate-bonds-work", "expense-ratio-what-1-percent-costs"],
    },
    {
        id: "expense-ratio-what-1-percent-costs",
        title: "What a 1% Difference in Expense Ratio Costs Over 25 Years",
        summary:
            "A fund's expense ratio is taken out every day, quietly, from the money that would otherwise compound. A worked example of a ₹15,000 monthly SIP in two funds that differ only in cost, and how to judge whether a higher cost earns its keep.",
        ...DATE,
        readTime: "5 min read",
        category: "Mutual Funds",
        categorySlug: "mutual-funds",
        image: "/blog/expense-ratio-cost.svg",
        author: AUTHOR,
        tags: ["Expense Ratio", "Mutual Funds", "SIP", "Costs", "Calculators"],
        content: [
            {
                heading: "A small number taken every day",
                body: [
                    "The expense ratio is the yearly fee a fund charges, as a share of your money. You never see a bill: it is deducted from the fund's assets every day, so the NAV you see is already after costs.",
                    "Because the fee comes out of money that would otherwise compound, a 1% difference does far more damage over 25 years than 25 times 1% of one year's balance.",
                ],
            },
            {
                heading: "Two funds that differ only in cost",
                body: [
                    "Take a ₹15,000 monthly SIP for 25 years in two funds that both earn 12% a year before costs. One charges 0.5% a year, the other 1.5%.",
                ],
                blocks: [{ type: "calc-fund-costs", title: "The same SIP in a 0.5% and a 1.5% fund", sip: 15000, years: 25, grossReturn: 12, costA: 0.5, costB: 1.5 }],
            },
            {
                heading: "When a higher cost earns its keep",
                body: [
                    "A higher expense ratio is not automatically a bad deal. It pays for active management, which aims to beat the index, and in a regular plan it includes the distributor's fee for advice and service. The question is whether you get that value back.",
                ],
                blocks: [
                    {
                        type: "checklist",
                        title: "Questions to ask about a fund's cost",
                        items: [
                            "After costs, has the fund beaten its benchmark over five years and more, not just the last year?",
                            "For an index fund, where the aim is only to match the index, a low cost and low tracking error are what matter.",
                            "Are you getting something for the fee: help choosing funds, rebalancing, tax planning, someone to call in a falling market?",
                            "Compare expense ratios within the same category; an equity fund and a liquid fund are not comparable.",
                        ],
                    },
                    { type: "callout", title: "Compare two funds' costs", text: "The fund costs tool shows the effect of any two expense ratios on your own SIP or lump sum.", href: "/income-plan#fund-costs", cta: "Open the planner" },
                ],
            },
        ],
        faqs: [
            { question: "Where do I find a fund's expense ratio?", answer: "Fund houses publish the current expense ratio of every plan on their websites and in the monthly factsheet, and AMFI publishes them too. It can change, within SEBI's limits, so check the latest figure." },
        ],
        sources: [CALC_SOURCE, "Expense ratios are deducted daily from the fund's assets; the illustration treats the cost as a reduction in the yearly return."],
        relatedPostIds: ["mutual-fund-vs-fd-after-tax", "top-equity-mutual-funds-2026"],
    },
];
