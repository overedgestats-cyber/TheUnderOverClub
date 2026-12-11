import { CompetitionBadges, ClubBadge } from "@/components/football/FootballBadges";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";
import { pageMetadata, SITE_URL } from "@/lib/seo/metadata";
import { getTeamLeague, teamLeagues, teamPath, summarize, type TeamMatch } from "@/lib/seo-stats/team-stats";
import styles from "../../../centre.module.css";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ league: string; slug: string }> };
const readTeam = cache(async (leagueSlug: string, slug: string) => {
  const league = teamLeagues.find(l=>l.slug===leagueSlug);
  const id = Number(slug.match(/-(\d+)$/)?.[1]);
  if (!league || !Number.isSafeInteger(id) || id<=0) notFound();
  const data = await getTeamLeague(league);
  const team = data.teams.find(t=>t.id===id);
  if (!team) notFound();
  const path = teamPath(team);
  if (path !== "/statistics/teams/"+leagueSlug+"/"+slug) permanentRedirect(path);
  return { team, data, path };
});
export async function generateMetadata({params}: Props) {
  const p = await params;
  const {team,data,path}=await readTeam(p.league,p.slug);
  return pageMetadata(team.name+" Statistics "+data.season+"/"+String(data.season+1).slice(-2)+" | Goals, BTTS & Form",team.name+" football statistics in "+team.league.name+": current-season goals, Over/Under 2.5, BTTS, home and away form and recent results.",path);
}
const pct=(n:number,total:number)=>total?(100*n/total).toFixed(1)+"%":"—";
const avg=(n:number,total:number)=>total?(n/total).toFixed(2):"—";
const dateFmt=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Berlin",day:"numeric",month:"short",year:"numeric"});
function stats(matches: TeamMatch[]) {
  const s=summarize(matches);
  return [
    ["Matches played",String(s.n)],["Wins / draws / losses",s.wins+" / "+s.draws+" / "+s.losses],
    ["Goals scored",String(s.gf)],["Goals conceded",String(s.ga)],
    ["Goals scored per match",avg(s.gf,s.n)],["Goals conceded per match",avg(s.ga,s.n)],
    ["Total goals per match",avg(s.gf+s.ga,s.n)],["Over 2.5 goals",pct(s.over,s.n)],["Under 2.5 goals",pct(s.under,s.n)],
    ["Over 1.5 goals",pct(s.over15,s.n)],["Under 1.5 goals",pct(s.n-s.over15,s.n)],["Over 3.5 goals",pct(s.over35,s.n)],["Under 3.5 goals",pct(s.n-s.over35,s.n)],["First-half goal",pct(s.halfGoal,s.halfSample)+" ("+s.halfSample+" sampled)"],["Points per match",avg(s.wins*3+s.draws,s.n)],["Both teams to score",pct(s.btts,s.n)],["Clean sheets",pct(s.clean,s.n)],["Failed to score",pct(s.blank,s.n)],
  ];
}
export default async function TeamPage({params}:Props) {
  const p=await params; const {team,data,path}=await readTeam(p.league,p.slug);
  const s=summarize(team.matches), recent=team.matches.slice(0,10), home=team.matches.filter(m=>m.home),away=team.matches.filter(m=>!m.home);
  const columns=[stats(team.matches),stats(home),stats(away),stats(team.matches.slice(0,5))];
  const season=data.season+"/"+String(data.season+1).slice(-2);
  const breadcrumbs={"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:[{name:"Home",item:SITE_URL},{name:"Football statistics",item:SITE_URL+"/statistics"},{name:"Team statistics",item:SITE_URL+"/statistics/teams"},{name:team.name,item:SITE_URL+path}].map((x,i)=>({"@type":"ListItem",position:i+1,...x}))};
  return <main className={styles.page}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumbs).replace(/</g,"\\u003c")}}/>
    <nav className={styles.crumbs} aria-label="Breadcrumb"><Link href="/statistics">Football statistics</Link> / <Link href="/statistics/teams">Teams</Link> / {team.name}</nav>
    <header className={styles.hero}><span className={styles.eyebrow}><CompetitionBadges id={team.league.id} country={team.league.country} size={26}/>{team.league.name} · {season}</span><h1><ClubBadge id={team.id} logo={team.logo} size={48}/>{team.name} Football Statistics</h1><p>{team.name} season goal statistics, Over/Under 2.5, BTTS and recent form from {s.n} completed {team.league.name} matches.</p></header>
    <div className={styles.metrics}>{[["Matches played",String(s.n)],["Average total goals",avg(s.gf+s.ga,s.n)],["Over 2.5 goals",pct(s.over,s.n)],["Under 2.5 goals",pct(s.under,s.n)],["Both teams to score",pct(s.btts,s.n)],["Clean sheets",pct(s.clean,s.n)]].map(([label,value])=><div className={styles.metric} key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
    <section className={styles.panel}><h2>{team.name} goal trends</h2><p>{s.over} of {s.n} league matches finished with three or more goals, while {s.under} finished with two or fewer. Both teams scored in {s.btts} matches. {team.name} scored {s.gf} goals and conceded {s.ga}.</p><p>At home, {team.name} recorded {pct(summarize(home).over,home.length)} Over 2.5 matches ({home.length} matches played); away, the rate was {pct(summarize(away).over,away.length)} ({away.length} matches played).</p></section>
    <section className={styles.panel}><h2>Home, away and recent form comparison</h2><div className={styles.tableWrap}><table className={styles.table}><thead><tr><th scope="col">Metric</th><th scope="col">Season</th><th scope="col">Home</th><th scope="col">Away</th><th scope="col">Last 5</th></tr></thead><tbody>{columns[0].map(([label],i)=><tr key={label}><th scope="row">{label}</th>{columns.map((col,j)=><td key={j}>{col[i][1]}</td>)}</tr>)}</tbody></table></div></section>
    <section className={styles.panel}><h2>{team.name} recent match results</h2><div className={styles.tableWrap}><table className={styles.table}><thead><tr><th scope="col">Opponent</th><th scope="col">Date</th><th scope="col">Venue</th><th scope="col">Score (team–opponent)</th><th scope="col">Result</th></tr></thead><tbody>{recent.map(m=>{const opponent=data.teams.find(t=>t.id===m.opponentId);return <tr key={m.id}><th scope="row"><ClubBadge id={m.opponentId} logo={opponent?.logo}/>{opponent?<Link href={teamPath(opponent)} prefetch={false}>{m.opponent}</Link>:m.opponent}</th><td>{dateFmt.format(new Date(m.date))}</td><td>{m.home?"Home":"Away"}</td><td>{m.scored}–{m.conceded}</td><td>{m.scored>m.conceded?"Win":m.scored===m.conceded?"Draw":"Loss"}</td></tr>})}</tbody></table></div></section>
    <p className={styles.note}>Source: API-Football · Completed domestic league matches only · Last refreshed {dateFmt.format(new Date(data.updatedAt))}. These are observed historical rates, not forecasts.</p>
    <nav className={styles.nav}><Link href={"/statistics/leagues/"+team.league.slug}>{team.league.name} statistics</Link><Link href="/statistics/teams">All football teams</Link><Link href={"/analysis/"+team.league.slug}>{team.league.name} fixture analysis</Link><Link href="/predictions">Official football predictions</Link></nav>
  </main>;
}
