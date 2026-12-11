import "server-only";

import { PAID_STATISTICS_MARKETS } from "@/lib/statistics/helpers";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export type VoidPickHistoryRow = {
  id: string;
  match: string;
  leagueId?: number | null;
  country?: string | null;
  homeLogo?: string | null;
  awayLogo?: string | null;
  competition: string;
  kickoffAt: string | null;
  publishedAt: string;
  settledAt: string | null;
  market: string;
  selection: string;
  odds: number | null;
  finalHomeScore: number | null;
  finalAwayScore: number | null;
};

type VoidRecord = {
  id: string;
  fixture_id: string;
  market: string;
  selection: string;
  odds: number | string | null;
  published_at: string;
  settled_at: string | null;
  final_home_score: number | null;
  final_away_score: number | null;
};

type FixtureRow = {
  id: string;
  home_team_name: string;
  away_team_name: string;
  competition_name: string;
  competition_country: string | null;
  provider_league_id: number | null;
  home_team_logo_url: string | null;
  away_team_logo_url: string | null;
  kickoff_at: string;
};

/** Read already-settled VOID picks. Never modifies results, stakes, or history. */
export async function getVoidPickHistory(
  tier: "free" | "paid",
): Promise<VoidPickHistoryRow[]> {
  const db = createAdminSupabaseClient();
  const rows: VoidRecord[] = [];
  const table = tier === "free" ? "free_pick_publications" : "recommendations";

  for (let offset = 0; ; offset += 200) {
    let query = db
      .from(table)
      .select("id,fixture_id,market,selection,odds,published_at,settled_at,final_home_score,final_away_score")
      .eq("result_status", "void")
      .order("published_at", { ascending: false })
      .order("id", { ascending: true })
      .range(offset, offset + 199);

    if (tier === "paid") query = query.eq("access_tier", "paid").in("market", PAID_STATISTICS_MARKETS);

    const { data, error } = await query;
    if (error) throw new Error(`Could not load ${tier} VOID picks: ${error.message}`);

    rows.push(...((data ?? []) as VoidRecord[]));
    if (!data || data.length < 200) break;
  }

  if (rows.length === 0) return [];

  const fixtureIds = [...new Set(rows.map((row) => row.fixture_id))];
  const fixturesById = new Map<string, FixtureRow>();

  for (let offset = 0; offset < fixtureIds.length; offset += 150) {
    const { data, error } = await db
      .from("fixtures")
      .select("id,home_team_name,away_team_name,competition_name,competition_country,provider_league_id,home_team_logo_url,away_team_logo_url,kickoff_at")
      .in("id", fixtureIds.slice(offset, offset + 150));

    if (error) throw new Error(`Could not load VOID match details: ${error.message}`);
    for (const fixture of (data ?? []) as FixtureRow[]) {
      fixturesById.set(fixture.id, fixture);
    }
  }

  return rows.map((row) => {
    const fixture = fixturesById.get(row.fixture_id);
    const numericOdds = row.odds === null ? null : Number(row.odds);
    return {
      id: row.id,
      match: fixture
        ? `${fixture.home_team_name} vs ${fixture.away_team_name}`
        : "Match information unavailable",
      leagueId: fixture?.provider_league_id ?? null,
      country: fixture?.competition_country ?? null,
      homeLogo: fixture?.home_team_logo_url ?? null,
      awayLogo: fixture?.away_team_logo_url ?? null,
      competition: fixture?.competition_name ?? "—",
      kickoffAt: fixture?.kickoff_at ?? null,
      publishedAt: row.published_at,
      settledAt: row.settled_at,
      market: row.market,
      selection: row.selection,
      odds: numericOdds !== null && Number.isFinite(numericOdds) ? numericOdds : null,
      finalHomeScore: row.final_home_score,
      finalAwayScore: row.final_away_score,
    };
  });
}
