import type { MetadataRoute } from "next";
import { getPublishedPosts } from "@/lib/cms/blog";
import { getPublishedNewsArticles } from "@/lib/cms/news";
import { CALCULATORS } from "@/lib/calculators-meta";
import { courseLevels, createTopicSlug, getCourseTopicEntries } from "@/lib/course-curriculum";
import { MUTUAL_FUNDS_DATA } from "@/lib/mutual-funds-data";
import { type NewsArticle, getNewsPage } from "@/lib/news";
import { absoluteUrl } from "@/lib/seo";

// Served at /sitemap.xml. Every indexable route is listed here so a crawler does
// not have to discover them by following links alone. Priorities are relative:
// the calculators are the pages this site most wants found.
// News changes through the day and posts are published from the admin panel,
// so the sitemap is rebuilt hourly rather than only at deploy time.
export const revalidate = 3600;

// The backend lists the last 30 days of news; older stories stay reachable
// but are not advertised. If the backend is down the sitemap simply has no
// news entries this hour.
async function recentNews(): Promise<NewsArticle[]> {
    const articles: NewsArticle[] = [];
    for (let page = 1; page <= 20; page++) {
        const data = await getNewsPage({ page, pageSize: 50 });
        articles.push(...data.results);
        if (!data.next) break;
    }
    return articles;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const now = new Date();

    const staticRoutes: MetadataRoute.Sitemap = [
        { url: absoluteUrl("/"), lastModified: now, changeFrequency: "weekly", priority: 1 },
        { url: absoluteUrl("/calculators"), lastModified: now, changeFrequency: "monthly", priority: 0.9 },
        { url: absoluteUrl("/mutual-funds"), lastModified: now, changeFrequency: "daily", priority: 0.9 },
        { url: absoluteUrl("/income-plan"), lastModified: now, changeFrequency: "monthly", priority: 0.8 },
        { url: absoluteUrl("/ipo"), lastModified: now, changeFrequency: "hourly", priority: 0.8 },
        { url: absoluteUrl("/top-sip-funds"), lastModified: now, changeFrequency: "daily", priority: 0.7 },
        { url: absoluteUrl("/sif-tracker/compare"), lastModified: now, changeFrequency: "daily", priority: 0.7 },
        { url: absoluteUrl("/research"), lastModified: now, changeFrequency: "monthly", priority: 0.8 },
        { url: absoluteUrl("/blog"), lastModified: now, changeFrequency: "daily", priority: 0.8 },
        { url: absoluteUrl("/news"), lastModified: now, changeFrequency: "hourly", priority: 0.8 },
        { url: absoluteUrl("/privacy-policy"), lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    ];

    const calculatorRoutes: MetadataRoute.Sitemap = CALCULATORS.map((calculator) => ({
        url: absoluteUrl(`/calculators/${calculator.slug}`),
        lastModified: now,
        changeFrequency: "monthly",
        priority: 0.9,
    }));

    const blogRoutes: MetadataRoute.Sitemap = (await getPublishedPosts()).map((article) => ({
        url: absoluteUrl(`/blog/${article.id}`),
        lastModified: new Date(article.updatedAt ?? article.publishedAt ?? article.date),
        changeFrequency: "monthly",
        priority: 0.7,
    }));

    const fundRoutes: MetadataRoute.Sitemap = MUTUAL_FUNDS_DATA.map((fund) => ({
        url: absoluteUrl(`/mutual-funds/${fund.slug}`),
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.7,
    }));

    // Only the canonical slug form is listed. The route also accepts numeric
    // slugs ("/research/1"), but listing both would advertise duplicates.
    const levelRoutes: MetadataRoute.Sitemap = courseLevels.map((level) => ({
        url: absoluteUrl(`/research/${level.id}`),
        lastModified: now,
        changeFrequency: "monthly",
        priority: 0.6,
    }));

    const topicRoutes: MetadataRoute.Sitemap = getCourseTopicEntries().map((entry) => ({
        url: absoluteUrl(`/research/${entry.level.id}/${entry.courseModule.id}/${createTopicSlug(entry.topic)}`),
        lastModified: now,
        changeFrequency: "monthly",
        priority: 0.5,
    }));

    // Stories written in the admin panel are listed whatever their age: there
    // are few of them and they are not in the backend's 30-day window.
    const newsArticles = [...(await getPublishedNewsArticles()), ...(await recentNews())];
    const newsRoutes: MetadataRoute.Sitemap = newsArticles.map((article) => ({
        url: absoluteUrl(`/news/${article.slug}`),
        lastModified: new Date(article.published_at),
        changeFrequency: "monthly",
        priority: 0.6,
    }));

    return [...staticRoutes, ...calculatorRoutes, ...blogRoutes, ...fundRoutes, ...levelRoutes, ...topicRoutes, ...newsRoutes];
}
