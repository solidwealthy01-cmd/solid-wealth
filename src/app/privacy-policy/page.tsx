import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
    title: "Privacy Policy",
    description:
        "Privacy Policy for Solid Wealth website and mobile app — how we collect, use, and protect your data.",
    path: "/privacy-policy",
    keywords: ["solid wealth privacy policy", "solidwealth app privacy"],
});

const LAST_UPDATED = "December 14, 2026";

const SECTIONS = [
    {
        title: "1. Introduction",
        body: [
            "Solid Wealth (\"we\", \"our\", or \"us\") operates the Solid Wealth website (https://www.solidwealthindia.com) and the SolidWealth mobile application. This Privacy Policy explains what information we collect, how we use it, and the choices you have when using our website and mobile app.",
        ],
    },
    {
        title: "2. Information We Collect",
        body: [
            "Information you provide voluntarily: When you subscribe to daily market and NAV alerts or submit a contact inquiry, we collect your name, email address, optional mobile number, and selected investment interests.",
            "Device and diagnostic data: In the SolidWealth mobile app, we use Firebase Crashlytics to collect crash logs, stack traces, and basic device/OS information to diagnose and fix stability issues. If you enable push notifications, Firebase Cloud Messaging (FCM) generates a device push token so we can deliver alerts.",
            "Usage analytics: On our website, we use privacy-friendly analytics (Vercel Analytics) to understand aggregate traffic and page performance.",
            "Local preferences: The mobile app stores preferences such as your theme mode, saved funds watchlist, and cached market summaries locally on your device.",
        ],
    },
    {
        title: "3. How We Use Your Information",
        body: [
            "To deliver daily market summaries, mutual fund NAV updates, news, and educational content you requested.",
            "To send push notifications or email alerts when you opt in.",
            "To respond to your questions and advisory inquiries.",
            "To monitor app crashes, prevent abuse, and improve performance and user experience.",
        ],
    },
    {
        title: "4. Third-Party Services & External Links",
        body: [
            "We rely on trusted third-party infrastructure providers, including Google Firebase (Cloud Messaging and Crashlytics) and Vercel, which process technical data in accordance with their respective privacy policies.",
            "Our website and app may contain links to third-party investment platforms or external websites (for example, \"Invest Now\" links). We are not responsible for the privacy practices of external sites, and we encourage you to review their privacy policies.",
        ],
    },
    {
        title: "5. Data Security & Retention",
        body: [
            "We use HTTPS encryption in transit for all communications between our app, website, and servers. We retain subscription and inquiry records only as long as necessary to provide the requested service or as required by applicable law.",
        ],
    },
    {
        title: "6. Your Choices & Data Deletion",
        body: [
            "You can pause or update your alert subscription at any time from the SolidWealth app or by contacting us.",
            "You can disable push notifications at any time in your device settings, and clear locally cached preferences by clearing app data or uninstalling the app.",
            "To request access to, correction of, or deletion of your personal data, email us at solidwealthy@gmail.com.",
        ],
    },
    {
        title: "7. Children's Privacy",
        body: [
            "Solid Wealth is intended for individuals aged 18 and older. We do not knowingly collect personal information from children under 18.",
        ],
    },
    {
        title: "8. Financial Disclaimer",
        body: [
            "Content, calculators, and AI assistant responses provided on Solid Wealth are for educational and informational purposes only and do not constitute personalized financial, tax, or investment advice. Mutual fund investments are subject to market risks.",
        ],
    },
    {
        title: "9. Changes to This Policy",
        body: [
            "We may update this Privacy Policy from time to time. Any updates will be posted on this page with a revised \"Last updated\" date.",
        ],
    },
    {
        title: "10. Contact Us",
        body: [
            "If you have any questions about this Privacy Policy or your data, please contact us at solidwealthy@gmail.com.",
        ],
    },
];

export default function PrivacyPolicyPage() {
    return (
        <>
            <JsonLd
                data={[
                    breadcrumbJsonLd([
                        { name: "Home", path: "/" },
                        { name: "Privacy Policy", path: "/privacy-policy" },
                    ]),
                ]}
            />
            <main className="min-h-screen bg-[#FFFDF4] pt-28 pb-20 px-4 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-4xl">
                    <div className="mb-10">
                        <span className="inline-block rounded-full bg-[#fe9800]/15 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#d97706]">
                            Legal
                        </span>
                        <h1 className="mt-4 text-3xl sm:text-5xl font-bold tracking-tight text-[#0f172a]">
                            Privacy Policy
                        </h1>
                        <p className="mt-3 text-sm sm:text-base text-slate-600">
                            Last updated: {LAST_UPDATED}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-10 shadow-sm space-y-8">
                        {SECTIONS.map((section) => (
                            <section key={section.title} className="space-y-3">
                                <h2 className="text-xl sm:text-2xl font-bold text-[#0f172a]">
                                    {section.title}
                                </h2>
                                {section.body.map((paragraph, idx) => (
                                    <p
                                        key={idx}
                                        className="text-sm sm:text-base leading-relaxed text-slate-700"
                                    >
                                        {paragraph}
                                    </p>
                                ))}
                            </section>
                        ))}

                        <div className="border-t border-slate-200 pt-6 flex flex-wrap items-center justify-between gap-4 text-sm text-slate-600">
                            <p>
                                Questions? Email{" "}
                                <a
                                    href="mailto:solidwealthy@gmail.com"
                                    className="font-semibold text-[#d97706] hover:underline"
                                >
                                    solidwealthy@gmail.com
                                </a>
                            </p>
                            <Link
                                href="/"
                                className="font-semibold text-[#0f172a] hover:text-[#d97706] transition-colors"
                            >
                                ← Back to Home
                            </Link>
                        </div>
                    </div>
                </div>
            </main>
        </>
    );
}
