import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Montserrat } from "next/font/google";
import type { HeroContent } from "@/lib/cms/hero";
import { cn } from "@/lib/utils";
import { HeroGridGlow } from "./hero-grid-glow";
import "./hero-section.css";

const montserrat = Montserrat({
    subsets: ["latin"],
    weight: ["500", "600", "700", "800", "900"],
    variable: "--font-montserrat",
    display: "swap",
});

// Where each floating card starts before it settles into place, so they appear
// to come out from behind the phone. --fz is the layer it ends on.
type EmergeStyle = CSSProperties & { "--fx": string; "--fy": string; "--fz": number };
const emerge = (fx: number, fy: number, fz: number, delay: number): EmergeStyle => ({
    "--fx": `${fx}px`,
    "--fy": `${fy}px`,
    "--fz": fz,
    animationDelay: `${delay}ms`,
});

const goals = [
    { name: "Retirement", status: "On track", onTrack: true, delay: "sw-d5" },
    { name: "Child's education", status: "On track", onTrack: true, delay: "sw-d6" },
    { name: "New home", status: "Review due", onTrack: false, delay: "sw-d7" },
];

const bars = [
    { height: 45, gradient: "#fba83a, #ffe2b8" },
    { height: 70, gradient: "#ee6a1a, #fbc27a" },
    { height: 55, gradient: "#fba83a, #ffe2b8" },
    { height: 85, gradient: "#ee6a1a, #fbc27a" },
    { height: 62, gradient: "#fba83a, #ffe2b8" },
    { height: 100, gradient: "#b4560a, #ee6a1a" },
    { height: 74, gradient: "#ee6a1a, #fbc27a" },
];

const trendPaths = ["m22 7-8.5 8.5-5-5L2 17", "M16 7h6v6"];

const categories: { label: string; icon: ReactNode }[] = [
    { label: "Equity", icon: trendPaths.map((d) => <path key={d} d={d} />) },
    { label: "Debt", icon: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" /> },
    { label: "Hybrid", icon: <><circle cx="12" cy="12" r="10" /><path d="M12 2v20" /><path d="M12 12h10" /></> },
    { label: "Index", icon: <><path d="M3 3v18h18" /><path d="M7 15l4-4 3 3 5-6" /></> },
    { label: "ELSS tax saver", icon: <><path d="M4 2v20l4-2 4 2 4-2 4 2V2l-4 2-4-2-4 2Z" /><path d="M8 10h8" /><path d="M8 14h5" /></> },
    { label: "SIPs", icon: <><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4" /><path d="M8 2v4" /><path d="M3 10h18" /></> },
];

function Icon({ children, size }: { children: ReactNode; size: number }) {
    return (<svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>);
}

export function HeroSection({ hero }: { hero: HeroContent }) {
    return (<section className={cn(montserrat.variable, "sw-hero antialiased")}>
      <div className="sw-hero-top">
        <div aria-hidden="true" className="sw-hero-dome"/>

        {/* Phone with the example plan, and the cards floating around it */}
        <div aria-hidden="true" className="sw-stage-wrap">
          <div className="sw-stage">
            <div className="sw-stage-glass sw-rise sw-d1"/>

            <div className="sw-float sw-card-portfolio sw-emerge flex flex-col gap-1.5" style={emerge(215, 60, 1, 750)}>
              <span className="text-xs font-semibold text-[#5a3a2c]">{hero.portfolioCard.label}</span>
              <span className="sw-hero-font text-[34px] font-black leading-[1.1] tracking-[-0.035em] tabular-nums">{hero.portfolioCard.value}</span>
              {hero.portfolioCard.change && (<span className="inline-flex h-[22px] items-center self-start rounded-full bg-[#dcf3e3] px-2 text-xs font-bold text-[#15803d]">
                  {hero.portfolioCard.change}
                </span>)}
              <div className="h-[70px] rounded-xl bg-[linear-gradient(180deg,#fff3e0_0%,#ffe2b8_100%)]"/>
            </div>

            <div className="sw-phone sw-rise sw-d1">
              <div className="sw-phone-screen">
                <div className="flex justify-center pt-3">
                  <span className="sw-hero-font inline-flex h-7 items-center rounded-full bg-[#2a1008] px-4 text-[9px] font-extrabold tracking-[0.16em] text-[#fba83a]">YOUR PLAN</span>
                </div>
                <div className="flex flex-col gap-4 px-5 pt-5">
                  <span className="sw-hero-font sw-rise sw-d3 text-[11px] font-extrabold tracking-[0.14em] text-[#b4560a]">ALL GOALS</span>
                  <div className="sw-rise sw-d4 flex items-center gap-3.5">
                    <svg width="92" height="92" viewBox="0 0 84 84">
                      <circle cx="42" cy="42" r="34" fill="none" stroke="#fff3e0" strokeWidth="10"/>
                      <circle className="sw-ring" cx="42" cy="42" r="34" fill="none" stroke="#ee6a1a" strokeWidth="10" strokeLinecap="round" strokeDasharray="132 214" transform="rotate(-90 42 42)"/>
                      <text x="42" y="47" textAnchor="middle" fontFamily="var(--font-montserrat), sans-serif" fontSize="16" fontWeight="900" fill="#3b1a0e">62%</text>
                    </svg>
                    <div className="flex flex-col gap-0.5">
                      <span className="sw-hero-font text-2xl font-black tracking-[-0.03em]">₹31.40 L</span>
                      <span className="text-xs font-semibold text-[#5a3a2c]">invested so far</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    {goals.map((goal) => (<div key={goal.name} className={cn("sw-goal-row sw-rise", goal.delay)}>
                        <span>{goal.name}</span>
                        <span className={goal.onTrack ? "text-[#15803d]" : "text-[#b4560a]"}>{goal.status}</span>
                      </div>))}
                  </div>
                </div>
              </div>
            </div>

            <div className="sw-float sw-card-sip sw-emerge inline-flex items-center gap-3.5" style={emerge(290, -80, 3, 950)}>
              <span className="sw-hero-font text-lg font-black tracking-[-0.02em]">{hero.sipCard.amount}</span>
              <span className="text-xs font-semibold text-[#5a3a2c]">/month</span>
              <span className="inline-flex h-[34px] items-center rounded-[10px] bg-[#3b1a0e] px-3.5 text-xs font-bold text-[#fff4dd]">SIP</span>
            </div>

            <div className="sw-float sw-card-invested sw-emerge flex flex-col gap-1.5" style={emerge(-298, -40, 3, 850)}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#5a3a2c]">Total invested</span>
                <span className="text-base font-bold tracking-[2px] text-[#879bb8]">···</span>
              </div>
              <span className="sw-hero-font text-[32px] font-black leading-[1.1] tracking-[-0.035em]">₹6,85,000</span>
              <div className="flex h-[92px] items-end gap-[7px] pt-2">
                {bars.map((bar, i) => (<span key={i} className="sw-bar" style={{
                height: `${bar.height}%`,
                backgroundImage: `linear-gradient(180deg, ${bar.gradient})`,
                animationDelay: `${890 + i * 90}ms`,
            }}/>))}
              </div>
            </div>

            <div className="sw-float sw-card-gain sw-emerge inline-flex items-center gap-1.5 text-sm font-bold" style={emerge(-355, 90, 3, 1050)}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                {trendPaths.map((d) => <path key={d} d={d}/>)}
              </svg>
              + ₹2,405
            </div>
          </div>
        </div>

        <div className="sw-hero-copy flex flex-col items-center gap-6 text-center">
          <h1 className="sw-hero-font sw-hero-title">
            <span className="sw-hero-title-lead sw-rise sw-d2">{hero.headlineLead}</span>
            {hero.headlineHighlight && <span className="sw-hero-title-tail sw-rise sw-d3">{hero.headlineHighlight}</span>}
          </h1>
          <p className="sw-rise sw-d4 m-0 max-w-[32em] text-pretty text-[17px] font-semibold leading-[1.55] sm:text-[19px]">
            {hero.subtext}
          </p>
          <div className="sw-rise sw-d5 flex flex-wrap justify-center gap-3 pt-1">
            <Link href={hero.primaryCta.href} className="sw-hero-font sw-cta sw-cta-primary">
              {hero.primaryCta.label}
              <Icon size={18}><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></Icon>
            </Link>
            <Link href={hero.secondaryCta.href} className="sw-hero-font sw-cta sw-cta-secondary">
              {hero.secondaryCta.label}
            </Link>
          </div>
        </div>
      </div>

      <HeroGridGlow/>

      <ul aria-label="Fund types we cover" className="sw-hero-font sw-hero-categories sw-rise sw-d6">
        {categories.map((category) => (<li key={category.label} className="inline-flex items-center gap-2.5">
            <Icon size={24}>{category.icon}</Icon>
            {category.label}
          </li>))}
      </ul>

      <div className="sw-hero-tab">
        <div aria-hidden="true" className="sw-hero-tab-layer bg-[rgba(255,226,184,0.55)] shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]" style={{ left: "9%", right: "9%", top: 0 }}/>
        <div aria-hidden="true" className="sw-hero-tab-layer bg-[rgba(255,240,214,0.8)] shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]" style={{ left: "5%", right: "5%", top: 22 }}/>
        <div className="sw-hero-tab-face">
          <p className="m-0 max-w-[60em] text-center text-xs leading-[18px] text-[#495973]">
            Example figures shown for illustration.{hero.strip.disclaimer && ` ${hero.strip.disclaimer}`}
          </p>
        </div>
      </div>
    </section>);
}
