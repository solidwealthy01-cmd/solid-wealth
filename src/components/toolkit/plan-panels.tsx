"use client";

import { useMemo, useState } from "react";
import { CalcCard, Field, GroupTitle, Headline, Insight, Lead, RETURN_SHIFTS, ScenarioStrip, Tiles, YearChart, YearTable, inr, pctText } from "@/components/calculators/calc-ui";
import { inTodaysMoney, planGoal, project, yearsToDouble } from "@/lib/toolkit-engine";

// ---------------------------------------------------------------------------
// SIP

export function SipPanel() {
    const [sip, setSip] = useState(20_000);
    const [step, setStep] = useState(10);
    const [years, setYears] = useState(15);
    const [ret, setRet] = useState(12);
    const [wait, setWait] = useState(12);
    const [inflation, setInflation] = useState(6);

    const r = useMemo(() => {
        const base = { lump: 0, sip, sipStepPct: step, years, returnPct: ret };
        const main = project(base);
        const flat = project({ ...base, sipStepPct: 0 });
        const delayedYears = years - wait / 12;
        const late = delayedYears > 0 ? project({ ...base, years: delayedYears }) : null;
        const at = (shift: number) => inr(project({ ...base, shiftPct: shift }).finalValue);
        return { main, flat, late, at, real: inTodaysMoney(main.finalValue, years, inflation) };
    }, [sip, step, years, ret, wait, inflation]);

    const data = [{ year: 0, value: 0, invested: 0 }, ...r.main.rows.map((row) => ({ year: row.year, value: Math.round(row.balance), invested: Math.round(row.invested) }))];
    const growthShare = r.main.finalValue ? (r.main.gain / r.main.finalValue) * 100 : 0;

    return (
        <CalcCard
            inputs={
                <>
                    <Lead>A monthly SIP that rises with your income, with the cost of putting it off and what the result is worth after inflation.</Lead>
                    <GroupTitle>Your SIP</GroupTitle>
                    <Field id="tk-sip" label="Monthly SIP" value={sip} onChange={setSip} min={500} max={500_000} step={500} prefix="₹" />
                    <Field id="tk-sipstep" label="Increase SIP every year" hint="Match it to your usual pay rise" value={step} onChange={setStep} min={0} max={25} step={1} suffix="%" />
                    <Field id="tk-sipyears" label="Invest for" value={years} onChange={setYears} min={1} max={40} step={1} suffix="yrs" />
                    <Field id="tk-sipret" label="Assumed return a year" hint="Not a promise: equity returns vary a lot year to year" value={ret} onChange={setRet} min={1} max={20} step={0.5} suffix="%" />
                    <GroupTitle>What if</GroupTitle>
                    <Field id="tk-sipwait" label="You start later by" hint="Shows what the delay costs" value={wait} onChange={setWait} min={0} max={120} step={1} suffix="mo" />
                    <Field id="tk-sipinf" label="Inflation a year" hint="Used to show amounts in today's money" value={inflation} onChange={setInflation} min={0} max={10} step={0.5} suffix="%" />
                </>
            }
            results={
                <>
                    <Headline label={`Projected value after ${years} years`} value={inr(r.main.finalValue)} sub={`Worth ${inr(r.real)} in today's money.`} />
                    <YearChart label="SIP value and amount invested over time" data={data} series={[{ key: "value", label: "Value", colour: "#fe9800", area: true }, { key: "invested", label: "Money you put in", colour: "#94a3b8", dash: "5 4" }]} />
                    <Tiles
                        tiles={[
                            { label: "You invest", value: inr(r.main.invested) },
                            { label: "Projected growth", value: inr(r.main.gain), note: `${pctText(growthShare, 0)} of the final value` },
                            { label: "Grows to", value: `${(r.main.invested ? r.main.finalValue / r.main.invested : 0).toFixed(1)} times what you put in` },
                            { label: "SIP in the final year", value: `${inr(sip * Math.pow(1 + step / 100, years - 1))} a month` },
                            { label: "Extra from the yearly step-up", value: step ? inr(r.main.finalValue - r.flat.finalValue) : "–", note: step ? `against a flat ${inr(sip)} SIP` : "Set a step-up to see it" },
                            { label: `Cost of starting ${wait} months later`, value: wait ? inr(r.main.finalValue - (r.late?.finalValue ?? 0)) : "–", note: wait ? "less money at the same end date" : undefined },
                        ]}
                    />
                    <ScenarioStrip title="If returns turn out different, it grows to" items={RETURN_SHIFTS.map((s) => ({ label: s.label, value: r.at(s.shift), mid: s.mid }))} />
                    <Insight>
                        Of the {inr(r.main.finalValue)}, {inr(r.main.invested)} is your own money and {inr(r.main.gain)} is growth. The longer you stay invested, the bigger the growth share becomes, which is why starting earlier matters more than starting bigger.
                    </Insight>
                    <YearTable rows={r.main.rows} columns={[{ label: "Invested", cell: (x) => inr(x.invested) }, { label: "Growth", cell: (x) => inr(x.balance - x.invested) }, { label: "Value", cell: (x) => inr(x.balance) }]} />
                </>
            }
        />
    );
}

// ---------------------------------------------------------------------------
// Lump sum

export function LumpPanel() {
    const [amount, setAmount] = useState(1_000_000);
    const [years, setYears] = useState(12);
    const [ret, setRet] = useState(11);
    const [inflation, setInflation] = useState(6);

    const r = useMemo(() => {
        const base = { lump: amount, sip: 0, sipStepPct: 0, years, returnPct: ret };
        const main = project(base);
        return { main, at: (shift: number) => inr(project({ ...base, shiftPct: shift }).finalValue), real: inTodaysMoney(main.finalValue, years, inflation) };
    }, [amount, years, ret, inflation]);

    const data = [{ year: 0, value: amount, invested: amount }, ...r.main.rows.map((row) => ({ year: row.year, value: Math.round(row.balance), invested: amount }))];
    const realReturn = ((1 + ret / 100) / (1 + inflation / 100) - 1) * 100;

    return (
        <CalcCard
            inputs={
                <>
                    <Lead>One amount invested today and left to grow, with how long it takes to double and what it is really worth after inflation.</Lead>
                    <GroupTitle>Your investment</GroupTitle>
                    <Field id="tk-lump" label="Amount invested" value={amount} onChange={setAmount} min={10_000} max={100_000_000} step={10_000} prefix="₹" />
                    <Field id="tk-lumpyears" label="Invest for" value={years} onChange={setYears} min={1} max={40} step={1} suffix="yrs" />
                    <Field id="tk-lumpret" label="Assumed return a year" hint="Not a promise: returns vary and can be negative" value={ret} onChange={setRet} min={1} max={20} step={0.5} suffix="%" />
                    <Field id="tk-lumpinf" label="Inflation a year" hint="Used to show amounts in today's money" value={inflation} onChange={setInflation} min={0} max={10} step={0.5} suffix="%" />
                </>
            }
            results={
                <>
                    <Headline label={`Projected value after ${years} years`} value={inr(r.main.finalValue)} sub={`Worth ${inr(r.real)} in today's money.`} />
                    <YearChart label="Lump sum value over time" data={data} series={[{ key: "value", label: "Value", colour: "#fe9800", area: true }, { key: "invested", label: "Amount invested", colour: "#94a3b8", dash: "5 4" }]} />
                    <Tiles
                        tiles={[
                            { label: "You invest", value: inr(amount) },
                            { label: "Projected growth", value: inr(r.main.gain) },
                            { label: "Grows to", value: `${(amount ? r.main.finalValue / amount : 0).toFixed(1)} times` },
                            { label: `Time to double at ${ret}%`, value: `${yearsToDouble(ret).toFixed(1)} years` },
                            { label: "Real return after inflation", value: `${realReturn.toFixed(1)}% a year`, note: "What your buying power grows by" },
                            { label: "Worth in today's money", value: inr(r.real) },
                        ]}
                    />
                    <ScenarioStrip title="If returns turn out different, it grows to" items={RETURN_SHIFTS.map((s) => ({ label: s.label, value: r.at(s.shift), mid: s.mid }))} />
                    <YearTable rows={r.main.rows} columns={[{ label: "Invested", cell: () => inr(amount) }, { label: "Growth", cell: (x) => inr(x.balance - amount) }, { label: "Value", cell: (x) => inr(x.balance) }]} />
                </>
            }
        />
    );
}

// ---------------------------------------------------------------------------
// Goal planner

export function GoalPanel() {
    const [goal, setGoal] = useState(5_000_000);
    const [goalInf, setGoalInf] = useState(7);
    const [years, setYears] = useState(12);
    const [saved, setSaved] = useState(500_000);
    const [step, setStep] = useState(10);
    const [ret, setRet] = useState(12);

    const r = useMemo(() => {
        const input = { goalToday: goal, goalInflationPct: goalInf, years, saved, sipStepPct: step, returnPct: ret };
        const plan = planGoal(input);
        const path = project({ lump: saved, sip: plan.startingSip, sipStepPct: step, years, returnPct: ret });
        return { input, plan, path, at: (shift: number) => planGoal(input, shift).startingSip };
    }, [goal, goalInf, years, saved, step, ret]);

    const { plan } = r;
    const data = [{ year: 0, value: saved }, ...r.path.rows.map((row) => ({ year: row.year, value: Math.round(row.balance) }))];

    return (
        <CalcCard
            inputs={
                <>
                    <Lead>Start from what the goal costs today. We raise the cost for inflation, subtract what you have already saved, then work out the monthly amount.</Lead>
                    <GroupTitle>Your goal</GroupTitle>
                    <Field id="tk-goal" label="Goal cost in today's money" hint="What it would cost if you paid now" value={goal} onChange={setGoal} min={100_000} max={200_000_000} step={100_000} prefix="₹" />
                    <Field id="tk-goalinf" label="Price rise for this goal a year" hint="Education and medical costs often rise faster" value={goalInf} onChange={setGoalInf} min={0} max={12} step={0.5} suffix="%" />
                    <Field id="tk-goalyears" label="Years to goal" value={years} onChange={setYears} min={1} max={40} step={1} suffix="yrs" />
                    <GroupTitle>Your plan</GroupTitle>
                    <Field id="tk-goalsaved" label="Already saved for it" value={saved} onChange={setSaved} min={0} max={100_000_000} step={50_000} prefix="₹" />
                    <Field id="tk-goalstep" label="Increase SIP every year" value={step} onChange={setStep} min={0} max={25} step={1} suffix="%" />
                    <Field id="tk-goalret" label="Assumed return a year" value={ret} onChange={setRet} min={1} max={20} step={0.5} suffix="%" />
                </>
            }
            results={
                <>
                    <Headline
                        label="Monthly SIP to start with"
                        value={plan.gap > 0 ? inr(plan.startingSip) : "Already on track"}
                        sub={plan.gap <= 0 ? "Your savings alone are expected to reach the goal." : step ? `rising ${step}% a year. With no yearly increase you would need ${inr(plan.flatSip)} a month.` : "kept the same every year."}
                    />
                    <YearChart label="Savings growing towards the goal" data={data} series={[{ key: "value", label: "Your savings plus SIP", colour: "#fe9800", area: true }]} targetLine={{ value: plan.targetCost, label: `Goal ${inr(plan.targetCost)}` }} />
                    <Tiles
                        tiles={[
                            { label: `Goal cost in ${years} years`, value: inr(plan.targetCost), note: `${inr(goal)} today at ${goalInf}% a year` },
                            { label: "Your savings could grow to", value: inr(plan.savingsGrow) },
                            { label: "Gap to fill", value: inr(plan.gap) },
                            { label: "Or one extra lump sum today", value: inr(plan.lumpToday), note: "instead of the SIP" },
                            { label: "You will put in through the SIP", value: inr(Math.max(0, r.path.invested - saved)) },
                            { label: "Growth does this much of the work", value: plan.targetCost ? pctText(((plan.targetCost - r.path.invested) / plan.targetCost) * 100, 0) : "–", note: "of the final goal amount" },
                        ]}
                    />
                    <ScenarioStrip title="If returns turn out different, the starting SIP is" items={RETURN_SHIFTS.map((s) => ({ label: s.label, value: inr(r.at(s.shift)), mid: s.mid }))} />
                    <YearTable rows={r.path.rows} columns={[{ label: "Invested", cell: (x) => inr(x.invested) }, { label: "Value", cell: (x) => inr(x.balance) }, { label: "Goal reached", cell: (x) => pctText(plan.targetCost ? (x.balance / plan.targetCost) * 100 : 0, 0) }]} />
                </>
            }
        />
    );
}
