import type { MetadataRoute } from "next";
import { predictionArchivePath, predictionPath } from "@/lib/free-picks/prediction-url";
import { getFreePredictionSitemapEntries } from "@/lib/free-picks/public-free-picks";
import { SITE_URL } from "@/lib/seo/metadata";

import { guideArticles } from "@/lib/guides/articles";
import { leagueLinks, statisticsLinks } from "@/lib/seo-stats/navigation";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = SITE_URL;
  const predictions = await getFreePredictionSitemapEntries();

  const guidePages: MetadataRoute.Sitemap = [
    {
      url: `${base}/guides`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...guideArticles.map((article) => ({
      url: `${base}/guides/${article.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];

  return [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/today`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}${predictionArchivePath}` },
    ...predictions.map((pick) => ({ url: `${base}${predictionPath(pick)}` })),
    { url: `${base}/statistics`, changeFrequency: "daily", priority: 0.8 },
    ...statisticsLinks.map(item => ({url: base+item.href, changeFrequency:"daily" as const, priority:0.8})),
    ...leagueLinks.map(item => ({url:base+"/statistics/leagues/"+item.slug,changeFrequency:"daily" as const,priority:0.8})),
    { url: `${base}/subscription`, changeFrequency: "monthly", priority: 0.8 },
    ...guidePages,
    { url: `${base}/about`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/terms`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/privacy`, changeFrequency: "monthly", priority: 0.4 },
    {
      url: `${base}/responsible-play`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    { url: `${base}/contact`, changeFrequency: "monthly", priority: 0.5 },
  ];
}
