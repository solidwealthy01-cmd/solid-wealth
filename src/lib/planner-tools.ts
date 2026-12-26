// The tools on the /income-plan page. Kept outside the client component so the
// server page and the sitemap can list them too.

export type PlannerToolId = "income" | "sip" | "lump" | "goal" | "sip-vs-lump" | "fund-vs-fd" | "fund-costs";

export interface PlannerTool {
    id: PlannerToolId;
    group: "Plan" | "Compare";
    /** Short name for the tool rail. */
    label: string;
    /** One line under the name in the rail. */
    blurb: string;
    /** Heading above the tool. */
    title: string;
    /** The question the tool answers, shown beside the heading. */
    question: string;
}

export const PLANNER_TOOLS: PlannerTool[] = [
    { id: "income", group: "Plan", label: "Income plan (SWP)", blurb: "How long a monthly income lasts", title: "Income plan", question: "How long will my money last, how much can I withdraw, or how much do I need to invest?" },
    { id: "sip", group: "Plan", label: "SIP", blurb: "A monthly SIP that steps up", title: "SIP planner", question: "What does a monthly SIP grow to, and what does waiting a year cost?" },
    { id: "lump", group: "Plan", label: "Lump sum", blurb: "One amount left to grow", title: "Lump sum planner", question: "What does one amount grow to, and how long until it doubles?" },
    { id: "goal", group: "Plan", label: "Goal planner", blurb: "The SIP a goal needs", title: "Goal planner", question: "How much do I need to invest each month to reach a goal on time?" },
    { id: "sip-vs-lump", group: "Compare", label: "SIP vs lump sum", blurb: "Same money, two ways", title: "SIP vs lump sum", question: "Is it better to invest all at once or a month at a time, and when does it flip?" },
    { id: "fund-vs-fd", group: "Compare", label: "Fund vs FD", blurb: "What you keep after tax", title: "Mutual fund vs FD, after tax", question: "What do I actually keep after tax, and what return does a fund need to beat the FD?" },
    { id: "fund-costs", group: "Compare", label: "Fund costs", blurb: "What a higher expense ratio costs", title: "Fund costs", question: "How much does a higher expense ratio take from my money over the years?" },
];
