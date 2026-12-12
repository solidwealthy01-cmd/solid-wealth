import Image from "next/image";
import Link from "next/link";
import { BarChart3, Coins, Landmark, PiggyBank, Wallet, type LucideIcon } from "lucide-react";
import { isOptimizableImage } from "@/lib/blog-data";
import { cn } from "@/lib/utils";
import { type NewsArticle, type NewsCategory, timeAgo } from "@/lib/news";

const CATEGORY_ICONS: Record<NewsCategory, LucideIcon> = {
    markets: BarChart3,
    mutual_funds: PiggyBank,
    economy: Landmark,
    personal_finance: Wallet,
    commodities: Coins,
};

// Shown when an article has no photo, so every card keeps the same shape.
export function NewsImagePlaceholder({ category, className }: { category: NewsCategory; className?: string }) {
    const Icon = CATEGORY_ICONS[category] ?? BarChart3;
    return (
        <div
            className={cn(
                "flex h-full w-full items-center justify-center bg-gradient-to-br from-orange-50 via-white to-orange-100",
                className,
            )}
            aria-hidden="true"
        >
            <Icon className="size-10 text-[#ff8500]/70" strokeWidth={1.5} />
        </div>
    );
}

export function NewsCardImage({ article, sizes, priority = false }: { article: NewsArticle; sizes: string; priority?: boolean }) {
    if (!article.image_url) return <NewsImagePlaceholder category={article.category} />;
    return (
        <Image
            src={article.image_url}
            alt=""
            // Images uploaded in the admin panel or linked from other sites skip
            // the optimiser, which only accepts the hosts in next.config.ts.
            unoptimized={!isOptimizableImage(article.image_url)}
            fill
            sizes={sizes}
            priority={priority}
            className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
    );
}

interface NewsCardProps {
    article: NewsArticle;
    featured?: boolean;
}

export function NewsCard({ article, featured = false }: NewsCardProps) {
    return (
        <Link
            href={`/news/${article.slug}`}
            className={cn(
                "group flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white no-underline shadow-2xs transition-all hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-md",
                featured && "md:flex-row",
            )}
        >
            <div
                className={cn(
                    "relative aspect-[16/9] w-full shrink-0 overflow-hidden bg-gray-100",
                    featured && "md:aspect-auto md:w-1/2",
                )}
            >
                <NewsCardImage
                    article={article}
                    priority={featured}
                    sizes={featured ? "(min-width: 768px) 50vw, 100vw" : "(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"}
                />
            </div>
            <div className={cn("flex flex-1 flex-col gap-2 p-4 sm:p-5", featured && "md:justify-center md:p-8")}>
                <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="rounded-full border border-orange-200/70 bg-orange-50 px-2.5 py-0.5 font-extrabold uppercase tracking-wide text-[#e65100]">
                        {article.category_label}
                    </span>
                    <span className="text-gray-400">{timeAgo(article.published_at)}</span>
                </div>
                <h3
                    className={cn(
                        "font-bold leading-snug text-[#101828] transition-colors group-hover:text-[#ff8500]",
                        featured ? "text-xl sm:text-2xl" : "line-clamp-2 text-base",
                    )}
                >
                    {article.title}
                </h3>
                <p className={cn("text-sm leading-relaxed text-[#475467]", featured ? "line-clamp-4" : "line-clamp-3")}>
                    {article.summary}
                </p>
                <div className="mt-auto flex items-center justify-between pt-3 text-xs">
                    <span className="truncate text-gray-400">Source: {article.source_name}</span>
                    <span className="shrink-0 font-semibold text-[#ff8500]">Read brief →</span>
                </div>
            </div>
        </Link>
    );
}
