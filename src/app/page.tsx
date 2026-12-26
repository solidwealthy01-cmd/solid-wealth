import type { Metadata } from "next";
import { FeaturesSection } from "@/components/sections/features-section";
import { HeroSection } from "@/components/sections/hero-section";
import { MarketTicker } from "@/components/sections/market-ticker";
import { MarketsTodaySection } from "@/components/sections/markets-today-section";
import { MutualFundsSection } from "@/components/sections/mutual-funds-section";
import { ReviewsSection } from "@/components/sections/reviews-section";
import { DownloadAppSection } from "@/components/sections/download-app-section";
import { ContactUsSection } from "@/components/sections/contact-us-section";
import { getSiteContent } from "@/lib/cms/site-content";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
    title: "Solid Wealth | Mutual Fund Investing & Financial Calculators",
    description: "Invest in mutual funds with Solid Wealth. Free SIP, lumpsum and EMI calculators, live NAV data, fund research and advisory built for Indian investors.",
    path: "/",
    keywords: ["mutual fund investment india", "sip investment", "invest in mutual funds online", "financial calculators india", "wealth management india", "mutual fund nav"],
});

// The hero, features, reviews and contact text is edited in the admin panel. Saving there refreshes this page
// immediately; the timer is a safety net so a fresh deploy picks up saved text
// within a minute even though the build itself ran without it.
export const revalidate = 60;

export default async function Home() {
    const content = await getSiteContent();
    return (<>
      <HeroSection hero={content.hero} />
      <MarketTicker />
      <MarketsTodaySection />
      <MutualFundsSection />
      <FeaturesSection content={content.features} />
      <ReviewsSection content={content.reviews} />
      <ContactUsSection content={content.contact} />
      <DownloadAppSection />
    </>);
}
