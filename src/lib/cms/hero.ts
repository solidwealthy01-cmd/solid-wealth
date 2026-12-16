// Hero copy shape and the text the site shipped with. No server imports, so
// the admin form can use the defaults too.

export interface HeroContent {
    eyebrow: string;
    headlineLead: string;
    headlineHighlight: string;
    subtext: string;
    primaryCta: { label: string; href: string };
    secondaryCta: { label: string; href: string };
    sipCard: { label: string; amount: string; caption: string };
    portfolioCard: { label: string; change: string; value: string; caption: string };
    strip: { title: string; text: string; disclaimer: string };
}

export const DEFAULT_HERO: HeroContent = {
    eyebrow: "Start, run and review your mutual funds",
    headlineLead: "Invest with a plan,",
    headlineHighlight: "not a guess.",
    subtext: "Tell us what you are saving for and by when. We build the plan, set up your SIP and review it with you every year.",
    primaryCta: { label: "Plan this with us", href: "/#contact" },
    secondaryCta: { label: "Work out your numbers", href: "/calculators" },
    sipCard: { label: "Monthly SIP", amount: "₹15,000", caption: "On the 5th, every month" },
    portfolioCard: { label: "Your portfolio", change: "+20.5%", value: "₹8,40,000", caption: "Balanced · Moderate risk" },
    strip: {
        title: "Every fund you hold, in one place",
        text: "Track your SIPs, see what you have invested and what it is worth, and get a yearly review report.",
        disclaimer: "Mutual Fund investments are subject to market risks, read all scheme related documents carefully.",
    },
};
