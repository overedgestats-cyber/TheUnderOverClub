import { unstable_cache } from "next/cache";
import { NextResponse } from "next/server";
import { getFixturesByDate } from "@/lib/api-football/client";
import { getSofiaDate } from "@/lib/time/sofia";

export const dynamic = "force-dynamic";

// One date-level cache shared by all cards and visitors. No arbitrary fixture
// or date parameters are accepted, and no prediction data is returned.
const readScores = unstable_cache(async (date: string) => {
  const fixtures = await getFixturesByDate(date);
  return {
    updatedAt: new Date().toISOString(),
    scores: fixtures.flatMap(({ fixture, goals }) => {
      const status = fixture.status?.short;
      if (!status || status === "NS" || status === "TBD") return [];
      return [{
        fixtureId: fixture.id,
        status,
        elapsed: fixture.status?.elapsed ?? null,
        home: goals.home ?? null,
        away: goals.away ?? null,
      }];
    }),
  };
}, ["public-match-scores-v1"], { revalidate: 60 });

export async function GET() {
  const now = new Date();
  const today = getSofiaDate(now);
  const hour = Number(new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Sofia", hour: "2-digit", hourCycle: "h23",
  }).format(now));
  const dates = hour < 6
    ? [today, getSofiaDate(new Date(now.getTime() - 86400000))]
    : [today];
  try {
    const batches = await Promise.allSettled(dates.map(readScores));
    const successful = batches.flatMap((batch) => batch.status === "fulfilled" ? [batch.value] : []);
    if (!successful.length) throw new Error("Score provider unavailable");
    return NextResponse.json({
      scores: successful.flatMap(({ scores, updatedAt }) => scores.map((score) => ({ ...score, updatedAt }))),
      partial: successful.length !== dates.length,
    }, { headers: {
      "Cache-Control": "public, max-age=0, must-revalidate",
      "Vercel-CDN-Cache-Control": "public, s-maxage=60",
    } });
  } catch {
    return NextResponse.json({ error: "Scores temporarily unavailable" }, {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
