import "server-only";
import { unstable_cache } from "next/cache";
import { getCompletedLeagueFixtures, getCurrentEuropeanSeasonStartYear } from "./over25-leagues";

export const teamLeagues = [
  { id: 39, slug: "premier-league", name: "Premier League", country: "England" },
  { id: 140, slug: "la-liga", name: "La Liga", country: "Spain" },
  { id: 135, slug: "serie-a", name: "Serie A", country: "Italy" },
  { id: 78, slug: "bundesliga", name: "Bundesliga", country: "Germany" },
  { id: 61, slug: "ligue-1", name: "Ligue 1", country: "France" },
{"id":40,"slug":"championship","name":"Championship","country":"England"},
{"id":141,"slug":"segunda-division","name":"Segunda División","country":"Spain"},
{"id":136,"slug":"serie-b","name":"Serie B","country":"Italy"},
{"id":79,"slug":"2-bundesliga","name":"2. Bundesliga","country":"Germany"},
{"id":62,"slug":"ligue-2","name":"Ligue 2","country":"France"},
{"id":88,"slug":"eredivisie","name":"Eredivisie","country":"Netherlands"},
{"id":94,"slug":"primeira-liga","name":"Primeira Liga","country":"Portugal"},
{"id":144,"slug":"belgian-pro-league","name":"Belgian Pro League","country":"Belgium"},
{"id":207,"slug":"swiss-super-league","name":"Swiss Super League","country":"Switzerland"},
{"id":203,"slug":"super-lig","name":"Süper Lig","country":"Turkey"}
] as const;
export type TeamLeague = typeof teamLeagues[number];
export type TeamMatch = { id: number; date: string; opponent: string; opponentId: number; home: boolean; scored: number; conceded: number; firstHalfGoals?: number | null };
export type TeamSeason = { id: number; name: string; logo: string | null; league: TeamLeague; matches: TeamMatch[] };
export function teamPath(team: TeamSeason) {
  const name = team.name.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return "/statistics/teams/" + team.league.slug + "/" + (name || "team") + "-" + team.id;
}

const readLeague = unstable_cache(async (id: number, season: number) => {
  const league = teamLeagues.find(l => l.id === id);
  if (!league) throw new Error("Unsupported team league");
  const fixtures = await getCompletedLeagueFixtures(id, season);
  const teams = new Map<number, TeamSeason>();
  const seen = new Set<number>();
  for (const match of fixtures) {
    const home = match.teams?.home, away = match.teams?.away;
    const h = match.goals?.home, a = match.goals?.away;
    const fixtureId = match.fixture?.id, date = match.fixture?.date;
    if (match.fixture?.status?.short !== "FT" || typeof fixtureId !== "number" || seen.has(fixtureId) ||
        !date || !Number.isFinite(Date.parse(date)) ||
        typeof home?.id !== "number" || typeof away?.id !== "number" || !home.name || !away.name ||
        typeof h !== "number" || typeof a !== "number" || !Number.isInteger(h) || !Number.isInteger(a) || h < 0 || a < 0) continue;
    seen.add(fixtureId);
    for (const [team, opponent, isHome, scored, conceded] of [[home, away, true, h, a], [away, home, false, a, h]] as const) {
      const teamId = team.id!;
      const existing = teams.get(teamId) ?? { id: teamId, name: team.name!, logo: team.logo ?? null, league, matches: [] };
      existing.matches.push({ id: fixtureId, date, opponent: opponent.name!, opponentId: opponent.id!, home: isHome, scored, conceded, firstHalfGoals: typeof match.score?.halftime?.home === "number" && typeof match.score?.halftime?.away === "number" && match.score.halftime.home >= 0 && match.score.halftime.away >= 0 ? match.score.halftime.home + match.score.halftime.away : null });
      teams.set(teamId, existing);
    }
  }
  if (!teams.size) throw new Error("No completed matches for " + league.name);
  return { league, season, updatedAt: new Date().toISOString(), teams: [...teams.values()].map(team => ({ ...team, matches: team.matches.sort((a,b) => Date.parse(b.date)-Date.parse(a.date)) })).sort((a,b)=>a.name.localeCompare(b.name)) };
}, ["football-team-season-stats-v2"], { revalidate: 43200 });

export async function getTeamLeague(league: TeamLeague) {
  return readLeague(league.id, getCurrentEuropeanSeasonStartYear());
}
export async function getTeamDirectory() {
  const result = await Promise.allSettled(teamLeagues.map(getTeamLeague));
  const groups = result.flatMap(r => r.status === "fulfilled" ? [r.value] : []);
  if (!groups.length) throw new Error("Team statistics temporarily unavailable");
  return { groups, partial: groups.length !== teamLeagues.length };
}
export function summarize(matches: TeamMatch[]) {
  const n = matches.length;
  const wins = matches.filter(m => m.scored > m.conceded).length;
  const draws = matches.filter(m => m.scored === m.conceded).length;
  const gf = matches.reduce((s,m)=>s+m.scored,0);
  const ga = matches.reduce((s,m)=>s+m.conceded,0);
  const over = matches.filter(m=>m.scored+m.conceded>=3).length;
  const btts = matches.filter(m=>m.scored>0&&m.conceded>0).length;
  const clean = matches.filter(m=>m.conceded===0).length;
  const blank = matches.filter(m=>m.scored===0).length;
  return { n,wins,draws,losses:n-wins-draws,gf,ga,over,under:n-over,btts,clean,blank, over15:matches.filter(m=>m.scored+m.conceded>=2).length, over35:matches.filter(m=>m.scored+m.conceded>=4).length, halfSample:matches.filter(m=>typeof m.firstHalfGoals==="number").length, halfGoal:matches.filter(m=>(m.firstHalfGoals??0)>0).length };
}
