import type { MetadataRoute } from "next";
import { predictionArchivePath, predictionPath } from "@/lib/free-picks/prediction-url";
import { getFreePredictionSitemapEntries } from "@/lib/free-picks/public-free-picks";
import { getTeamDirectory, teamPath } from "@/lib/seo-stats/team-stats";
import { getMatchDirectory, matchPath, canIndexMatch } from "@/lib/seo-stats/match-analysis";
import { SITE_URL } from "@/lib/seo/metadata";

import { guideArticles } from "@/lib/guides/articles";
import { leagueLinks, statisticsLinks } from "@/lib/seo-stats/navigation";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = SITE_URL;
  const predictions = await getFreePredictionSitemapEntries();
  const directory = await getTeamDirectory().catch(() => null);
  const teams = directory?.groups.flatMap(group => group.teams) ?? [];

  const matchDirectory = await getMatchDirectory().catch(() => null);
  const matchGroups = matchDirectory?.groups ?? [];
  const matchEntries = matchGroups.flatMap(group => group.matches.filter(match => canIndexMatch(group.matches, match)).map(match => ({ url: base + matchPath(group.league, group.season, match) })));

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
    ...["over-2-5","under-2-5","btts"].map(market=>({url:base+"/predictions/"+market,changeFrequency:"daily" as const})),
    ...predictions.map((pick) => ({ url: `${base}${predictionPath(pick)}` })),
    { url: `${base}/analysis`, changeFrequency: "daily" },
    ...matchGroups.map(group => ({ url: `${base}/analysis/${group.league.slug}`, changeFrequency: "daily" as const })),
    ...matchEntries,
    { url: `${base}/statistics/compare`, changeFrequency: "daily" },
    { url: `${base}/statistics/teams`, changeFrequency: "daily" },
    ...teams.map(team => ({ url: base + teamPath(team) })),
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
