// Editable homepage sections, navigation and footer: their shapes and the text
// the site shipped with. No server imports, so the admin editors can use the
// defaults too.
//
// Headings mark highlighted (orange) words with *asterisks* and line breaks
// with a new line, e.g. "What the *Clients* Say".

export interface LinkItem {
    label: string;
    href: string;
}

export interface FeatureSlide {
    title: string;
    description: string;
    subtitle: string;
    bullets: string[];
    image: string;
}

export interface FeaturesContent {
    label: string;
    heading: string;
    slides: FeatureSlide[];
}

// Tailwind only ships classes it finds written out in the source, so the
// avatar colours are a fixed list rather than free text.
export const REVIEW_COLORS = [
    { value: "bg-[#E03A3E]", label: "Red" },
    { value: "bg-[#00B2A9]", label: "Teal" },
    { value: "bg-[#F48C06]", label: "Orange" },
    { value: "bg-[#132644]", label: "Navy" },
    { value: "bg-[#7C3AED]", label: "Purple" },
    { value: "bg-[#16A34A]", label: "Green" },
] as const;

export interface ReviewItem {
    title: string;
    text: string;
    author: string;
    role: string;
    avatarColor: string;
}

export interface ReviewsContent {
    label: string;
    heading: string;
    // Exactly three: the section's scroll animation is built for three cards.
    reviews: ReviewItem[];
}

export interface ContactContent {
    label: string;
    heading: string;
    subtext: string;
    sources: string[];
    thankYouHeading: string;
    thankYouText: string;
}

export interface SocialLinks {
    linkedin: string;
    facebook: string;
    instagram: string;
    email: string;
}

export interface NavigationContent {
    navLinks: LinkItem[];
    footerText: string;
    footerLinks: LinkItem[];
    social: SocialLinks;
    copyright: string;
}

export const DEFAULT_FEATURES: FeaturesContent = {
    label: "Features",
    heading: "Powerful Tools for *Modern* Investors",
    slides: [
        {
            title: "01. Portfolio Dashboard",
            description: "The portfolio dashboard serves as the centerpiece of the app, offering users a real-time overview of their mutual fund investments. It consolidates key information, including total portfolio value, recent transactions, and performance trends, all in one place.",
            subtitle: "To simplify decision-making, the dashboard features:",
            bullets: ["Clear Visuals", "Quick Insights", "Customizable Views"],
            image: "/feature.png",
        },
        {
            title: "02. Seamless CAN Registration",
            description: "One of the most significant barriers for mutual fund investors is the tedious onboarding process, particularly the CAN (Common Account Number) registration. The app addresses this with a streamlined, integrated approach.",
            subtitle: "Core benefits include:",
            bullets: ["Direct Integration", "Simplified Steps", "Faster Approvals"],
            image: "/feature1.png",
        },
        {
            title: "03. Risk Analyzer",
            description: "One of the most significant barriers for mutual fund investors is the tedious onboarding process, particularly the CAN (Common Account Number) registration. The app addresses this with a streamlined, integrated approach.",
            subtitle: "Core benefits include:",
            bullets: ["Direct Integration", "Simplified Steps", "Faster Approvals"],
            image: "/feature2.png",
        },
    ],
};

export const DEFAULT_REVIEWS: ReviewsContent = {
    label: "Review Section",
    heading: "What the *Clients* Say",
    reviews: [
        {
            title: "Outstanding Wealth Planning",
            text: "Solid Wealth provided clear, strategic financial guidance that helped me make confident investment decisions. Their professionalism and personalized approach truly set them apart.",
            author: "Rajesh Mehta",
            role: "Business Owner",
            avatarColor: "bg-[#E03A3E]",
        },
        {
            title: "Game-Changing Platform",
            text: "The automated portfolio balancing and mutual fund tracking have made managing my investments effortless. I've seen consistent growth since moving my portfolio here.",
            author: "Priya Sharma",
            role: "Software Engineer",
            avatarColor: "bg-[#00B2A9]",
        },
        {
            title: "Secure and Trustworthy",
            text: "As a retiree, capital preservation is key. The transparency, robust security measures, and exceptional support team at Solid Wealth give me absolute peace of mind.",
            author: "Vikram Malhotra",
            role: "Retired Consultant",
            avatarColor: "bg-[#F48C06]",
        },
    ],
};

export const DEFAULT_CONTACT: ContactContent = {
    label: "CONTACT US",
    heading: "Let's Make *Financial*\n*Goals* Reality.",
    subtext: "Tell us your financial goals and we'll help create a strategy designed for long-term growth and security.",
    sources: ["Instagram", "Facebook", "Meta Ads", "Google Ads", "Website", "Other"],
    thankYouHeading: "Thank You for\n*Subscribing!*",
    thankYouText: "Welcome to the Solid Wealth community.\nYou'll now receive expert market insights, investment updates, and wealth-building strategies directly in your inbox.",
};

export const DEFAULT_NAVIGATION: NavigationContent = {
    navLinks: [
        { label: "Mutual Funds", href: "/#mutual-funds" },
        { label: "MF Research", href: "/mutual-funds" },
        { label: "Calculators", href: "/calculators" },
        { label: "Compare SIFs", href: "/sif-tracker/compare" },
        { label: "IPOs", href: "/ipo" },
        { label: "Learn Investment", href: "/research" },
        { label: "News", href: "/news" },
        { label: "Blog", href: "/blog" },
    ],
    footerText: "Solid Wealth is a trusted financial advisory firm dedicated to helping individuals and businesses grow, protect, and preserve their wealth through strategic investment solutions.",
    footerLinks: [
        { label: "Home", href: "/" },
        { label: "Learn Investment", href: "/research" },
        { label: "Calculators", href: "/calculators" },
        { label: "Compare SIFs", href: "/sif-tracker/compare" },
        { label: "IPOs", href: "/ipo" },
        { label: "Top SIP funds", href: "/top-sip-funds" },
        { label: "Mutual Funds", href: "/#mutual-funds" },
        { label: "Blogs", href: "/blog" },
        { label: "Privacy Policy", href: "/privacy-policy" },
    ],
    social: {
        linkedin: "https://www.linkedin.com/company/solid-wealth/?originalSubdomain=in",
        // "#" keeps the icons the footer already showed; blank hides an icon.
        facebook: "#",
        instagram: "#",
        email: "solidwealthy@gmail.com",
    },
    copyright: "Solidwealth © 2026",
};
