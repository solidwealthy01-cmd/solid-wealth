"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Calendar,
  Clock,
  ChevronRight,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Calculator,
  ArrowRight,
  FileText,
  LineChart as LineChartIcon,
  BookOpen,
  ShieldAlert,
} from "lucide-react";
import { BlogArticle, isOptimizableImage } from "@/lib/blog-data";
import type { ResolvedBlock } from "@/lib/blog-blocks";
import { PostBlocks } from "@/components/blog/post-blocks";

interface BlogDetailProps {
  article: BlogArticle;
  /** Charts and figures for each content section, worked out on the server. */
  blocks: ResolvedBlock[][];
  recentPosts: BlogArticle[];
  relatedPosts: BlogArticle[];
}

function sectionId(index: number): string {
  return `section-${index + 1}`;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

// Posts about SIFs get the live compare tool in their calls to action.
function isSifPost(article: BlogArticle): boolean {
  return article.tags.some((t) => /\bSIFs?\b|specialised investment fund/i.test(t)) || /\bSIFs?\b/.test(article.title);
}

// The page looks the post up on the server and passes it in, so drafts and
// posts added in the admin panel never need the whole list in the browser.
export function BlogDetail({ article, blocks, recentPosts, relatedPosts }: BlogDetailProps) {
  const [copied, setCopied] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [feedbackGiven, setFeedbackGiven] = useState(false);

  const isBonds = article.categorySlug === "bonds";
  const isSif = isSifPost(article);
  const headings = article.content.map((sec, idx) => ({ id: sectionId(idx), heading: sec.heading })).filter((h) => h.heading);

  const handleCopyLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleShare = (platform: "whatsapp" | "facebook" | "twitter" | "linkedin" | "telegram") => {
    if (typeof window === "undefined") return;
    const url = encodeURIComponent(window.location.href);
    const text = encodeURIComponent(article.title);

    const shareUrls = {
      whatsapp: `https://api.whatsapp.com/send?text=${text}%20${url}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
      twitter: `https://twitter.com/intent/tweet?text=${text}&url=${url}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${url}`,
      telegram: `https://t.me/share/url?url=${url}&text=${text}`,
    };

    window.open(shareUrls[platform], "_blank", "width=600,height=450");
  };

  return (
    <div className="min-h-screen bg-white font-sans text-[#1a2332]">
      {/* HERO: dark band with the headline, deck and byline */}
      <header className="relative overflow-hidden bg-[#0b1220] pt-24 text-white">
        <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 size-[520px] rounded-full bg-[#fe9800]/15 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-48 -left-32 size-[420px] rounded-full bg-[#0b63e5]/15 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-4 sm:px-6 lg:px-8 lg:pb-16">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
            <Link href="/" className="hover:text-white">
              Home
            </Link>
            <ChevronRight size={12} />
            <Link href="/blog" className="hover:text-white">
              Blog
            </Link>
            <ChevronRight size={12} />
            <Link href={`/blog?category=${article.categorySlug}`} className="hover:text-white">
              {article.category}
            </Link>
          </nav>

          <div className="mt-8 grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="inline-flex items-center gap-2 rounded-full border border-[#fe9800]/40 bg-[#fe9800]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#ffb547]">
                <span className="size-1.5 rounded-full bg-[#fe9800]" />
                {article.category}
              </p>
              <h1 className="font-display mt-4 text-3xl font-black leading-[1.1] tracking-tight sm:text-4xl md:text-5xl">
                {article.title}
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">{article.summary}</p>

              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-full bg-[#fe9800] text-sm font-black text-[#0b1220]">
                    {initials(article.author.name)}
                  </span>
                  <div className="leading-tight">
                    <p className="font-bold text-white">{article.author.name}</p>
                    <p className="text-xs text-slate-400">{article.author.role}</p>
                  </div>
                </div>
                <span className="hidden h-8 w-px bg-white/15 sm:block" />
                <span className="flex items-center gap-1.5 text-slate-300">
                  <Calendar size={14} className="text-slate-500" />
                  {article.date}
                </span>
                <span className="flex items-center gap-1.5 text-slate-300">
                  <Clock size={14} className="text-slate-500" />
                  {article.readTime}
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/10 bg-white/5 shadow-2xl shadow-black/40">
                <Image
                  src={article.image}
                  unoptimized={!isOptimizableImage(article.image)}
                  alt={article.title}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Layout Container (Left Column + Sticky Sidebar) */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          <main className="min-w-0 space-y-8 lg:col-span-8">
            {/* Social sharing bar */}
            <div className="flex items-center justify-between border-b border-gray-100 pb-4">
              <div className="flex items-center gap-2 sm:gap-3">
                <span className="mr-1 hidden text-xs font-bold uppercase tracking-wider text-gray-400 sm:inline">Share</span>
                <button
                  onClick={() => handleShare("whatsapp")}
                  className="flex size-8 cursor-pointer items-center justify-center rounded-full bg-[#25D366]/10 text-[#25D366] transition-colors hover:bg-[#25D366] hover:text-white"
                  title="Share on WhatsApp"
                  aria-label="Share on WhatsApp"
                >
                  <span className="text-xs font-black">W</span>
                </button>
                <button
                  onClick={() => handleShare("facebook")}
                  className="flex size-8 cursor-pointer items-center justify-center rounded-full bg-[#1877F2]/10 text-[#1877F2] transition-colors hover:bg-[#1877F2] hover:text-white"
                  title="Share on Facebook"
                  aria-label="Share on Facebook"
                >
                  <span className="text-xs font-black">f</span>
                </button>
                <button
                  onClick={() => handleShare("twitter")}
                  className="flex size-8 cursor-pointer items-center justify-center rounded-full bg-black/10 text-black transition-colors hover:bg-black hover:text-white"
                  title="Share on X"
                  aria-label="Share on X"
                >
                  <span className="text-xs font-black">𝕏</span>
                </button>
                <button
                  onClick={() => handleShare("linkedin")}
                  className="flex size-8 cursor-pointer items-center justify-center rounded-full bg-[#0A66C2]/10 text-[#0A66C2] transition-colors hover:bg-[#0A66C2] hover:text-white"
                  title="Share on LinkedIn"
                  aria-label="Share on LinkedIn"
                >
                  <span className="text-xs font-black">in</span>
                </button>
                <button
                  onClick={() => handleShare("telegram")}
                  className="flex size-8 cursor-pointer items-center justify-center rounded-full bg-[#0088cc]/10 text-[#0088cc] transition-colors hover:bg-[#0088cc] hover:text-white"
                  title="Share on Telegram"
                  aria-label="Share on Telegram"
                >
                  <span className="text-xs font-black">tg</span>
                </button>
                <button
                  onClick={handleCopyLink}
                  className="relative flex size-8 cursor-pointer items-center justify-center rounded-full bg-gray-100 text-gray-600 transition-colors hover:bg-gray-200"
                  title="Copy link"
                  aria-label="Copy link"
                >
                  {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                </button>
              </div>

              {copied && <span className="animate-fadeIn text-xs font-bold text-emerald-600">Link copied!</span>}
            </div>

            {/* Article sections, each followed by its charts and figures */}
            <div className="space-y-10 text-sm leading-relaxed text-[#2d3748] sm:text-base">
              {article.content.map((sec, idx) => (
                <section key={idx} id={sectionId(idx)} className="scroll-mt-28 space-y-3">
                  {sec.heading && (
                    <div className="space-y-1 pt-2">
                      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#fe9800]">
                        {String(idx + 1).padStart(2, "0")}
                      </p>
                      <h2 className="font-display text-xl font-black tracking-tight text-[#1a2332] sm:text-2xl">{sec.heading}</h2>
                    </div>
                  )}

                  {sec.body.map((p, pIdx) => (
                    <p key={pIdx} className="leading-relaxed text-gray-700">
                      {p}
                    </p>
                  ))}

                  {sec.bullets && sec.bullets.length > 0 && (
                    <ul className="list-disc space-y-2 pl-4 pt-1 text-gray-700 marker:text-[#fe9800]">
                      {sec.bullets.map((b, bIdx) => (
                        <li key={bIdx} className="leading-relaxed">
                          {b}
                        </li>
                      ))}
                    </ul>
                  )}

                  {blocks[idx]?.length > 0 && <PostBlocks blocks={blocks[idx]} />}
                </section>
              ))}
            </div>

            {/* Comparison table (the original bond posts use this) */}
            {article.comparisonTable && (
              <div className="my-8 overflow-hidden rounded-2xl border border-gray-200 shadow-xs">
                <div className="border-b border-gray-200 bg-[#FAFCFF] p-4">
                  <h3 className="text-base font-extrabold text-[#1a2332]">{article.comparisonTable.title}</h3>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-gray-200 bg-gray-50 text-[11px] font-bold uppercase text-gray-600">
                        {article.comparisonTable.headers.map((h, hIdx) => (
                          <th key={hIdx} className="px-4 py-3">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {article.comparisonTable.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="transition-colors hover:bg-gray-50/50">
                          <td className="w-1/4 bg-gray-50/30 px-4 py-3 font-bold text-[#1a2332]">{row.parameter}</td>
                          <td className="px-4 py-3 leading-relaxed text-gray-700">{row.corporate}</td>
                          <td className="px-4 py-3 leading-relaxed text-gray-700">{row.government}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {isBonds && <BondCalculator />}

            {/* FAQ accordion */}
            {article.faqs && article.faqs.length > 0 && (
              <div className="space-y-4 border-t border-gray-200 pt-8">
                <h3 className="font-display text-2xl font-black tracking-tight text-[#1a2332]">Frequently asked questions</h3>

                <div className="space-y-2.5">
                  {article.faqs.map((faq, fIdx) => {
                    const isOpen = openFaqIndex === fIdx;
                    return (
                      <div key={fIdx} className="overflow-hidden rounded-xl border border-gray-200 bg-white transition-colors">
                        <button
                          onClick={() => setOpenFaqIndex(isOpen ? null : fIdx)}
                          aria-expanded={isOpen}
                          className="flex w-full cursor-pointer items-center justify-between gap-4 p-4 text-left text-sm font-bold text-[#1a2332] hover:bg-gray-50/50 sm:text-base"
                        >
                          <span>{faq.question}</span>
                          <span className="shrink-0 text-gray-400">{isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}</span>
                        </button>

                        {isOpen && (
                          <div className="border-t border-gray-100 bg-[#FAFCFF] px-4 pb-4 pt-3 text-xs leading-relaxed text-gray-600 sm:text-sm">
                            {faq.answer}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Closing call to action */}
            <div className="relative overflow-hidden rounded-2xl bg-[#0b1220] p-6 text-white sm:p-8">
              <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-[#fe9800]/25 blur-2xl" />
              <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="max-w-md">
                  <p className="font-display text-xl font-black">Want a second opinion on your plan?</p>
                  <p className="mt-1.5 text-sm text-slate-300">
                    Talk to a Solid Wealth advisor about what fits your goals, time frame and taxes, before you invest.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href="/#contact"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#fe9800] px-5 py-2.5 text-xs font-black uppercase tracking-wider text-white shadow-md shadow-orange-500/30 hover:bg-[#e58900]"
                  >
                    Talk to us <ArrowRight size={14} />
                  </Link>
                  <Link
                    href={isSif ? "/sif-tracker/compare" : "/income-plan"}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-5 py-2.5 text-xs font-black uppercase tracking-wider text-white hover:bg-white/10"
                  >
                    {isSif ? "Compare SIFs" : "Try the calculators"}
                  </Link>
                </div>
              </div>
            </div>

            {/* Sources and disclaimer */}
            <div className="space-y-4 rounded-2xl border border-gray-200 bg-[#FAFCFF] p-5 text-xs leading-relaxed text-gray-500">
              {article.sources && article.sources.length > 0 && (
                <div>
                  <p className="mb-1.5 flex items-center gap-1.5 font-bold uppercase tracking-wider text-gray-600">
                    <BookOpen size={13} /> Sources
                  </p>
                  <ul className="list-disc space-y-1 pl-4">
                    {article.sources.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}
              <p className="flex gap-2">
                <ShieldAlert size={14} className="mt-0.5 shrink-0 text-gray-400" />
                <span>
                  This article is for education only and is not investment, tax or legal advice, or a recommendation to buy or sell any
                  product. Mutual fund and SIF investments are subject to market risks; read all scheme-related documents carefully. Past
                  performance does not guarantee future returns. Illustrations use assumed returns and are not forecasts.
                </span>
              </p>
            </div>

            {/* Feedback prompt */}
            <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-2xs sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-extrabold text-[#1a2332]">Was this article useful?</p>
                <p className="text-xs text-gray-500">Help us improve our research by sharing your thoughts.</p>
              </div>
              <button
                onClick={() => setFeedbackGiven(true)}
                className={`cursor-pointer rounded-full border px-4 py-2 text-xs font-bold transition-colors ${
                  feedbackGiven
                    ? "border-orange-300 bg-orange-50 text-[#e65100]"
                    : "border-gray-200 bg-white text-gray-700 shadow-2xs hover:border-orange-200 hover:bg-orange-50/50 hover:text-[#fe9800]"
                }`}
              >
                {feedbackGiven ? "Thank you for your feedback!" : "LEAVE FEEDBACK"}
              </button>
            </div>
          </main>

          {/* RIGHT COLUMN: sticky sidebar */}
          <aside className="space-y-6 lg:sticky lg:top-24 lg:col-span-4">
            {headings.length > 1 && (
              <nav aria-label="On this page" className="hidden rounded-2xl border border-gray-200 bg-white p-5 shadow-xs lg:block">
                <h4 className="border-b border-gray-100 pb-2 text-sm font-black uppercase tracking-wider text-[#1a2332]">On this page</h4>
                <ol className="mt-3 space-y-2">
                  {headings.map((h, i) => (
                    <li key={h.id}>
                      <a href={`#${h.id}`} className="group flex gap-2.5 text-xs leading-snug text-gray-600 hover:text-[#e65100]">
                        <span className="font-bold tabular-nums text-[#fe9800]">{String(i + 1).padStart(2, "0")}</span>
                        <span className="group-hover:underline">{h.heading}</span>
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}

            <SidebarCta isBonds={isBonds} isSif={isSif} />

            <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-xs">
              <h4 className="border-b border-gray-100 pb-2 text-sm font-black uppercase tracking-wider text-[#1a2332]">Recent posts</h4>
              <div className="space-y-3.5 divide-y divide-gray-100">
                {recentPosts.map((post) => (
                  <div key={post.id} className="pt-3 first:pt-0">
                    <Link href={`/blog/${post.id}`} className="group block space-y-1">
                      <h5 className="line-clamp-2 text-xs font-bold leading-snug text-[#1a2332] transition-colors group-hover:text-[#fe9800]">
                        {post.title}
                      </h5>
                      <div className="flex items-center gap-2 text-[10px] text-gray-400">
                        <span>{post.date}</span>
                        <span>•</span>
                        <span>{post.readTime}</span>
                      </div>
                    </Link>
                  </div>
                ))}
              </div>
            </div>

            {relatedPosts.length > 0 && (
              <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-xs">
                <h4 className="border-b border-gray-100 pb-2 text-sm font-black uppercase tracking-wider text-[#1a2332]">Related posts</h4>
                <div className="space-y-3">
                  {relatedPosts.map((rPost) => (
                    <Link key={rPost.id} href={`/blog/${rPost.id}`} className="group flex items-center gap-3">
                      <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                        <Image src={rPost.image} unoptimized={!isOptimizableImage(rPost.image)} alt={rPost.title} fill sizes="48px" className="object-cover" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h6 className="truncate text-xs font-bold text-[#1a2332] transition-colors group-hover:text-[#fe9800]">{rPost.title}</h6>
                        <span className="text-[10px] text-gray-400">{rPost.readTime}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}

function SidebarCta({ isBonds, isSif }: { isBonds: boolean; isSif: boolean }) {
  const cta = isBonds
    ? { icon: <FileText size={28} />, title: "Invest in Bonds on Solid Wealth", text: "Fixed returns. Clear terms. Compare yields and invest in minutes with research backing.", href: "/#contact", label: "Get started" }
    : isSif
      ? { icon: <LineChartIcon size={28} />, title: "Compare SIFs live", text: "Put up to five SIFs side by side against the Nifty, with daily NAVs, drawdowns and volatility.", href: "/sif-tracker/compare", label: "Open the tracker" }
      : { icon: <Calculator size={28} />, title: "Plan it before you invest it", text: "SIP, lump sum, SWP income, goals and fund-vs-FD after tax, all in one place.", href: "/income-plan", label: "Open the planner" };
  return (
    <div className="space-y-4 rounded-2xl border border-orange-200/80 bg-white p-6 text-center shadow-xs">
      <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-orange-100 text-[#fe9800]">{cta.icon}</div>
      <div className="space-y-1">
        <h4 className="text-lg font-black text-[#1a2332]">{cta.title}</h4>
        <p className="text-xs leading-relaxed text-gray-500">{cta.text}</p>
      </div>
      <Link
        href={cta.href}
        className="inline-flex w-full items-center justify-center rounded-full bg-[#fe9800] px-6 py-3 text-xs font-black uppercase tracking-wider text-white shadow-md shadow-orange-500/20 transition-all hover:bg-[#e58900]"
      >
        {cta.label}
      </Link>
    </div>
  );
}

// The fixed-income calculator the bond posts have always carried.
function BondCalculator() {
  const [amount, setAmount] = useState<number>(100000);
  const [rate, setRate] = useState<number>(9.5);
  const [years, setYears] = useState<number>(5);
  const futureValue = Math.round(amount * Math.pow(1 + rate / 100, years));
  const interest = futureValue - amount;

  return (
    <div className="my-8 space-y-4 rounded-2xl border border-orange-200/80 bg-orange-50/20 p-6 shadow-xs">
      <div className="flex items-center gap-2 border-b border-orange-100 pb-3">
        <Calculator size={18} className="text-[#fe9800]" />
        <h3 className="text-base font-extrabold text-[#1a2332]">Bond yield and compounding calculator</h3>
      </div>
      <p className="text-xs text-gray-600">See what an amount grows to at a given yield, compounded yearly, over your chosen tenure.</p>

      <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-3">
        <label className="space-y-1">
          <span className="text-xs font-bold text-gray-600">Investment amount (₹)</span>
          <input type="number" step="10000" value={amount} onChange={(e) => setAmount(Math.max(1000, Number(e.target.value)))} className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-bold" />
        </label>
        <label className="space-y-1">
          <span className="text-xs font-bold text-gray-600">Yearly yield (%)</span>
          <input type="number" step="0.1" value={rate} onChange={(e) => setRate(Math.max(1, Number(e.target.value)))} className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-bold" />
        </label>
        <label className="space-y-1">
          <span className="text-xs font-bold text-gray-600">Tenure (years)</span>
          <input type="number" min="1" max="25" value={years} onChange={(e) => setYears(Math.min(25, Math.max(1, Number(e.target.value))))} className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-bold" />
        </label>
      </div>

      <div className="grid grid-cols-3 gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-2xs">
        <div>
          <span className="text-[10px] font-bold uppercase text-gray-400">Invested</span>
          <p className="mt-0.5 text-sm font-black text-[#1a2332] sm:text-base">₹{amount.toLocaleString("en-IN")}</p>
        </div>
        <div>
          <span className="text-[10px] font-bold uppercase text-emerald-700">Interest</span>
          <p className="mt-0.5 text-sm font-black text-emerald-700 sm:text-base">+₹{interest.toLocaleString("en-IN")}</p>
        </div>
        <div>
          <span className="text-[10px] font-bold uppercase text-blue-700">Maturity value</span>
          <p className="mt-0.5 text-sm font-black text-[#0B63E5] sm:text-base">₹{futureValue.toLocaleString("en-IN")}</p>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs">
        <span className="text-gray-500">
          {(futureValue / Math.max(amount, 1)).toFixed(2)}x over {years} years, before tax
        </span>
        <Link href="/calculators" className="inline-flex items-center gap-1 font-bold text-[#e65100] hover:text-[#fe9800]">
          All calculators <ArrowRight size={13} />
        </Link>
      </div>
    </div>
  );
}
