"use client";

import { useMemo, useState } from "react";
import { CalcCard, Field, GroupTitle, Headline, Insight, Lead, Note, ScenarioStrip, Segmented, Tiles, YearChart, YearTable, inr, pctText } from "@/components/calculators/calc-ui";
import { MARKET_CRASH_PCT, breakEvenFundReturn, compareFundAndFd, compareFundCosts, compareSipAndLump, type MarketPath } from "@/lib/toolkit-engine";

const PATHS: { value: MarketPath; label: string }[] = [
    { value: "steady", label: "Steady" },
    { value: "crashFirst", label: "Falls first" },
    { value: "crashLast", label: "Falls last" },
];

function winnerText(sipMinusLump: number, sipName = "SIP", lumpName = "Lump sum"): string {
    return sipMinusLump >= 0 ? `${sipName} by ${inr(sipMinusLump)}` : `${lumpName} by ${inr(-sipMinusLump)}`;
}

// ---------------------------------------------------------------------------
// SIP versus lump sum

export function SipVsLumpPanel() {
    const [monthly, setMonthly] = useState(10_000);
    const [years, setYears] = useState(10);
    const [ret, setRet] = useState(12);
    const [path, setPath] = useState<MarketPath>("steady");

    const r = useMemo(() => {
        const current = compareSipAndLump(monthly, years, ret, path);
        const byPath = PATHS.map((p) => {
            const c = compareSipAndLump(monthly, years, ret, p.value);
            return { ...p, diff: c.sipFinal - c.lumpFinal };
        });
        return { current, byPath };
    }, [monthly, years, ret, path]);

    const c = r.current;
    const diff = c.sipFinal - c.lumpFinal;
    const data = [{ year: 0, sip: 0, lump: Math.round(c.totalInvested), invested: 0 }, ...c.rows.map((row) => ({ year: row.year, sip: Math.round(row.sip), lump: Math.round(row.lump), invested: Math.round(row.invested) }))];

    return (
        <CalcCard
            inputs={
                <>
                    <Lead>
                        The same money, two ways: invest it a month at a time, or put all of it in on day one. The market path lets you test what happens when a bad year comes early or late, with the same overall return.
                    </Lead>
                    <GroupTitle>The money</GroupTitle>
                    <Field id="tk-svl-monthly" label="Monthly SIP" hint="The lump sum is this amount × every month of the period" value={monthly} onChange={setMonthly} min={500} max={500_000} step={500} prefix="₹" />
                    <Field id="tk-svl-years" label="Invest for" value={years} onChange={setYears} min={2} max={40} step={1} suffix="yrs" />
                    <Field id="tk-svl-ret" label="Average return a year" value={ret} onChange={setRet} min={1} max={20} step={0.5} suffix="%" />
                    <GroupTitle>The market</GroupTitle>
                    <Segmented label="Market path" options={PATHS} value={path} onChange={setPath} />
                    <Note className="-mt-2">
                        {path === "steady" ? "Every year returns the same." : `A ${MARKET_CRASH_PCT}% fall in the ${path === "crashFirst" ? "first" : "last"} year, with the other years gaining enough that the overall return is still ${ret}% a year.`}
                    </Note>
                </>
            }
            results={
                <>
                    <Headline label={`Ahead after ${years} years`} value={winnerText(diff)} sub={`SIP ${inr(c.sipFinal)} against lump sum ${inr(c.lumpFinal)}, from the same ${inr(c.totalInvested)} of your money.`} />
                    <YearChart
                        label="SIP and lump sum value over time"
                        data={data}
                        series={[
                            { key: "lump", label: "Lump sum on day one", colour: "#0b63e5" },
                            { key: "sip", label: "SIP", colour: "#fe9800", area: true },
                            { key: "invested", label: "SIP money put in so far", colour: "#94a3b8", dash: "5 4" },
                        ]}
                    />
                    <Tiles
                        tiles={[
                            { label: "Total money invested", value: inr(c.totalInvested), note: "the same either way" },
                            { label: "SIP ends at", value: inr(c.sipFinal), note: `${(c.sipFinal / c.totalInvested).toFixed(2)}x your money` },
                            { label: "Lump sum ends at", value: inr(c.lumpFinal), note: `${(c.lumpFinal / c.totalInvested).toFixed(2)}x your money` },
                            { label: "Lump sum that matches this SIP", value: inr(c.lumpToMatchSip), note: "needed today, on a steady return" },
                        ]}
                    />
                    <ScenarioStrip title="Who comes out ahead in each market path" items={r.byPath.map((p) => ({ label: p.label, value: winnerText(p.diff), mid: p.value === path }))} />
                    <Insight>
                        On a steady, rising market the lump sum usually wins because all of the money starts working on day one. A SIP closes the gap when the market falls early, because it buys more units while prices are low, and over shorter periods it can come out ahead. And if you do not have the lump sum yet, a SIP is how you build it.
                    </Insight>
                    <YearTable rows={c.rows} columns={[{ label: "SIP money in", cell: (x) => inr(x.invested) }, { label: "SIP value", cell: (x) => inr(x.sip) }, { label: "Lump sum value", cell: (x) => inr(x.lump) }]} />
                </>
            }
        />
    );
}

// ---------------------------------------------------------------------------
// Mutual fund versus fixed deposit

export function FundVsFdPanel() {
    const [amount, setAmount] = useState(1_000_000);
    const [years, setYears] = useState(10);
    const [fund, setFund] = useState(12);
    const [fd, setFd] = useState(7);
    const [slab, setSlab] = useState(30);
    const [ltcg, setLtcg] = useState(12.5);
    const [exemption, setExemption] = useState(125_000);
    const [cess, setCess] = useState(4);
    const [inflation, setInflation] = useState(6);

    const r = useMemo(() => {
        const input = { amount, years, fundReturnPct: fund, fdRatePct: fd, slabPct: slab, ltcgPct: ltcg, ltcgExemption: exemption, cessPct: cess, inflationPct: inflation };
        const main = compareFundAndFd(input);
        return {
            input,
            main,
            breakEven: breakEvenFundReturn(input),
            at: (shift: number) => compareFundAndFd({ ...input, fundReturnPct: Math.max(0, fund + shift) }),
        };
    }, [amount, years, fund, fd, slab, ltcg, exemption, cess, inflation]);

    const m = r.main;
    const diff = m.fundAfterTax - m.fdAfterTax;
    const data = [{ year: 0, fund: amount, fd: amount, pre: amount }, ...m.rows.map((row) => ({ year: row.year, fund: Math.round(row.fundAfterTax), fd: Math.round(row.fdAfterTax), pre: Math.round(row.fundPreTax) }))];

    return (
        <CalcCard
            inputs={
                <>
                    <Lead>
                        What you actually keep: a mutual fund is taxed once when you sell, a fixed deposit is taxed every year on its interest. Change the tax settings if the rules or your slab differ.
                    </Lead>
                    <GroupTitle>The investment</GroupTitle>
                    <Field id="tk-fvf-amount" label="Amount invested" value={amount} onChange={setAmount} min={10_000} max={100_000_000} step={10_000} prefix="₹" />
                    <Field id="tk-fvf-years" label="For" hint="Held for a year or more, so equity gains count as long-term" value={years} onChange={setYears} min={1} max={30} step={1} suffix="yrs" />
                    <Field id="tk-fvf-fund" label="Assumed mutual fund return a year" hint="Not guaranteed, and can be negative in any year" value={fund} onChange={setFund} min={1} max={20} step={0.5} suffix="%" />
                    <Field id="tk-fvf-fd" label="FD interest rate a year" hint="Fixed when you book it" value={fd} onChange={setFd} min={3} max={10} step={0.1} suffix="%" />
                    <GroupTitle>Tax settings</GroupTitle>
                    <Field id="tk-fvf-slab" label="Your income-tax slab" hint="FD interest is added to your income" value={slab} onChange={setSlab} min={0} max={35} step={1} suffix="%" />
                    <Field id="tk-fvf-ltcg" label="Tax on long-term equity gains" hint="Rate announced in July 2024; check the current rule" value={ltcg} onChange={setLtcg} min={0} max={30} step={0.5} suffix="%" />
                    <Field id="tk-fvf-ex" label="Gains exempt each year" value={exemption} onChange={setExemption} min={0} max={500_000} step={5_000} prefix="₹" />
                    <Field id="tk-fvf-cess" label="Cess on tax" value={cess} onChange={setCess} min={0} max={10} step={0.5} suffix="%" />
                    <Field id="tk-fvf-inf" label="Inflation a year" value={inflation} onChange={setInflation} min={0} max={10} step={0.5} suffix="%" />
                </>
            }
            results={
                <>
                    <Headline
                        label={`After tax, after ${years} years`}
                        value={diff >= 0 ? `Fund ahead by ${inr(diff)}` : `FD ahead by ${inr(-diff)}`}
                        sub={`Fund ${inr(m.fundAfterTax)} against FD ${inr(m.fdAfterTax)} on ${inr(amount)}.`}
                        warn={diff < 0}
                    />
                    <YearChart
                        label="Fund and FD value after tax over time"
                        data={data}
                        series={[
                            { key: "fund", label: "Mutual fund, if sold that year (after tax)", colour: "#fe9800", area: true },
                            { key: "fd", label: "FD (after tax each year)", colour: "#0b63e5" },
                            { key: "pre", label: "Mutual fund before tax", colour: "#94a3b8", dash: "5 4" },
                        ]}
                    />
                    <Tiles
                        tiles={[
                            { label: "Tax on the fund, when sold", value: inr(m.fundTax), note: `${pctText(m.fundAfterTaxCagr, 2)} a year after tax` },
                            { label: "Tax paid on the FD, over the years", value: inr(m.fdTax), note: `${pctText(m.fdAfterTaxCagr, 2)} a year after tax` },
                            { label: "Fund in today's money", value: inr(m.fundReal), note: `${pctText(m.fundRealCagr, 2)} a year after tax and inflation` },
                            { label: "FD in today's money", value: inr(m.fdReal), note: `${pctText(m.fdRealCagr, 2)} a year after tax and inflation` },
                        ]}
                    />
                    <Insight>
                        {r.breakEven > 0
                            ? `The fund needs to return at least ${r.breakEven.toFixed(1)}% a year to match this FD after tax. The FD's rate is fixed; the fund's return is only an assumption, so the gap is the price of taking market risk.`
                            : "No fund return up to 50% a year would match this FD after tax with these settings."}
                        {m.fdRealCagr < 0 ? " After tax and inflation this FD loses buying power." : ""}
                    </Insight>
                    <ScenarioStrip
                        title="If the fund returns differ from your assumption"
                        items={[-4, 0, 4].map((shift) => {
                            const s = r.at(shift);
                            const d = s.fundAfterTax - s.fdAfterTax;
                            return { label: shift === 0 ? "As assumed" : `Fund returns ${Math.abs(shift)}% ${shift < 0 ? "lower" : "higher"}`, value: d >= 0 ? `Fund +${inr(d)}` : `FD +${inr(-d)}`, mid: shift === 0 };
                        })}
                    />
                    <YearTable rows={m.rows} columns={[{ label: "Fund (after tax)", cell: (x) => inr(x.fundAfterTax) }, { label: "FD (after tax)", cell: (x) => inr(x.fdAfterTax) }, { label: "Fund before tax", cell: (x) => inr(x.fundPreTax) }]} />
                </>
            }
        />
    );
}

// ---------------------------------------------------------------------------
// Fund versus fund: what costs do

export function FundCostsPanel() {
    const [sip, setSip] = useState(20_000);
    const [lump, setLump] = useState(0);
    const [years, setYears] = useState(20);
    const [aGross, setAGross] = useState(12);
    const [aCost, setACost] = useState(0.7);
    const [bGross, setBGross] = useState(12);
    const [bCost, setBCost] = useState(1.8);

    const r = useMemo(() => compareFundCosts({ lump, sip, sipStepPct: 0, years }, { grossReturnPct: aGross, expensePct: aCost }, { grossReturnPct: bGross, expensePct: bCost }), [lump, sip, years, aGross, aCost, bGross, bCost]);
    const diff = r.aFinal - r.bFinal;
    const data = [{ year: 0, a: lump, b: lump }, ...r.rows.map((row) => ({ year: row.year, a: Math.round(row.a), b: Math.round(row.b) }))];

    return (
        <CalcCard
            inputs={
                <>
                    <Lead>
                        A fund&apos;s yearly cost comes straight out of its return, every year, and compounds against you. Put two funds side by side to see what the difference adds up to. Enter each fund&apos;s return before costs and its expense ratio.
                    </Lead>
                    <GroupTitle>Your investment</GroupTitle>
                    <Field id="tk-fc-sip" label="Monthly SIP" value={sip} onChange={setSip} min={0} max={500_000} step={500} prefix="₹" />
                    <Field id="tk-fc-lump" label="Lump sum today" hint="Optional" value={lump} onChange={setLump} min={0} max={100_000_000} step={50_000} prefix="₹" />
                    <Field id="tk-fc-years" label="Invest for" value={years} onChange={setYears} min={1} max={40} step={1} suffix="yrs" />
                    <GroupTitle>Fund A</GroupTitle>
                    <Field id="tk-fc-ag" label="Return before costs, a year" value={aGross} onChange={setAGross} min={1} max={20} step={0.5} suffix="%" />
                    <Field id="tk-fc-ac" label="Expense ratio, a year" hint="Direct plans are usually lower than regular plans" value={aCost} onChange={setACost} min={0} max={3} step={0.05} suffix="%" />
                    <GroupTitle>Fund B</GroupTitle>
                    <Field id="tk-fc-bg" label="Return before costs, a year" value={bGross} onChange={setBGross} min={1} max={20} step={0.5} suffix="%" />
                    <Field id="tk-fc-bc" label="Expense ratio, a year" value={bCost} onChange={setBCost} min={0} max={3} step={0.05} suffix="%" />
                </>
            }
            results={
                <>
                    <Headline
                        label={`After ${years} years`}
                        value={Math.abs(diff) < 1 ? "No difference" : diff > 0 ? `Fund A ahead by ${inr(diff)}` : `Fund B ahead by ${inr(-diff)}`}
                        sub={`Fund A ${inr(r.aFinal)} against Fund B ${inr(r.bFinal)} on ${inr(r.aInvested)} invested.`}
                    />
                    <YearChart label="Fund A and Fund B value over time" data={data} series={[{ key: "a", label: "Fund A", colour: "#fe9800", area: true }, { key: "b", label: "Fund B", colour: "#0b63e5" }]} />
                    <Tiles
                        tiles={[
                            { label: "Fund A ends at", value: inr(r.aFinal), note: `net return ${pctText(aGross - aCost, 2)} a year` },
                            { label: "Fund B ends at", value: inr(r.bFinal), note: `net return ${pctText(bGross - bCost, 2)} a year` },
                            { label: "Costs took from Fund A", value: inr(r.aCostPaid), note: "against the same fund with no costs" },
                            { label: "Costs took from Fund B", value: inr(r.bCostPaid), note: "against the same fund with no costs" },
                        ]}
                    />
                    <Insight>
                        A gap of {pctText(Math.abs(aGross - aCost - (bGross - bCost)), 2)} a year in net return looks small, but over {years} years it changes the final amount by {r.aFinal ? pctText((Math.abs(diff) / Math.max(r.aFinal, r.bFinal)) * 100, 0) : "–"}. Compare funds on returns after costs, and over the same period, before choosing on past performance alone.
                    </Insight>
                    <YearTable rows={r.rows} columns={[{ label: "Fund A", cell: (x) => inr(x.a) }, { label: "Fund B", cell: (x) => inr(x.b) }, { label: "Gap", cell: (x) => inr(x.a - x.b) }]} />
                </>
            }
        />
    );
}
