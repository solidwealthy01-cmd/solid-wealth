// Hero copy shape and the text the site shipped with. No server imports, so
// the admin editor can use the defaults too.
//
// Keys kept from the previous hero design (headlineLead, headlineHighlight,
// subtext, the two buttons, portfolioCard, sipCard.amount, strip.disclaimer)
// keep their names so text saved before the redesign still shows.

export const HERO_ICONS = [
    { value: "trend", label: "Rising line" },
    { value: "shield", label: "Shield" },
    { value: "hybrid", label: "Split circle" },
    { value: "index", label: "Line chart" },
    { value: "receipt", label: "Receipt" },
    { value: "calendar", label: "Calendar" },
] as const;
export type HeroIcon = (typeof HERO_ICONS)[number]["value"];

export const HERO_GOAL_TONES = [
    { value: "good", label: "Green (on track)" },
    { value: "attention", label: "Orange (needs attention)" },
] as const;
export type HeroGoalTone = (typeof HERO_GOAL_TONES)[number]["value"];

export interface HeroGoal {
    name: string;
    status: string;
    tone: HeroGoalTone;
}

export interface HeroCategory {
    label: string;
    icon: HeroIcon;
}

export interface HeroContent {
    // First headline line, in the orange gradient.
    headlineLead: string;
    // Second headline line, in dark brown. Optional.
    headlineHighlight: string;
    subtext: string;
    primaryCta: { label: string; href: string };
    secondaryCta: { label: string; href: string };
    // Card behind the phone, top left.
    portfolioCard: { label: string; value: string; change: string };
    // Pill under the portfolio card.
    sipCard: { amount: string; period: string; tag: string };
    // Bar chart card, right of the phone. Bars are heights from 5 to 100.
    investedCard: { label: string; value: string; bars: number[] };
    // Small green chip, top right. Empty hides it.
    gainChip: string;
    // The phone screen.
    phone: {
        badge: string;
        heading: string;
        progress: number;
        amount: string;
        amountCaption: string;
        goals: HeroGoal[];
    };
    // Fund types on the orange band.
    categories: HeroCategory[];
    // The cream tab at the bottom: a note, then the disclaimer.
    strip: { note: string; disclaimer: string };
}

export const DEFAULT_HERO: HeroContent = {
    headlineLead: "Invest with a plan,",
    headlineHighlight: "not a guess.",
    subtext: "Tell us what you are saving for and by when. We build the plan, set up your SIP and review it with you every year.",
    primaryCta: { label: "Plan this with us", href: "/#contact" },
    secondaryCta: { label: "Work out your numbers", href: "/calculators" },
    portfolioCard: { label: "Your portfolio", value: "₹8,40,000", change: "+20.5%" },
    sipCard: { amount: "₹15,000", period: "/month", tag: "SIP" },
    investedCard: { label: "Total invested", value: "₹6,85,000", bars: [45, 70, 55, 85, 62, 100, 74] },
    gainChip: "+ ₹2,405",
    phone: {
        badge: "Your plan",
        heading: "All goals",
        progress: 62,
        amount: "₹31.40 L",
        amountCaption: "invested so far",
        goals: [
            { name: "Retirement", status: "On track", tone: "good" },
            { name: "Child's education", status: "On track", tone: "good" },
            { name: "New home", status: "Review due", tone: "attention" },
        ],
    },
    categories: [
        { label: "Equity", icon: "trend" },
        { label: "Debt", icon: "shield" },
        { label: "Hybrid", icon: "hybrid" },
        { label: "Index", icon: "index" },
        { label: "ELSS tax saver", icon: "receipt" },
        { label: "SIPs", icon: "calendar" },
    ],
    strip: {
        note: "Example figures shown for illustration.",
        disclaimer: "Mutual Fund investments are subject to market risks, read all scheme related documents carefully.",
    },
};

// Limits shared by the editor and the save action.
export const HERO_LIMITS = {
    goals: { min: 1, max: 3 },
    categories: { min: 1, max: 8 },
    bars: { min: 3, max: 10, low: 5, high: 100 },
} as const;
