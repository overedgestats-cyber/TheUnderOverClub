import { CompetitionBadges, MatchNames } from "@/components/football/FootballBadges";
import Link from "next/link";
import { notFound } from "next/navigation";
import { pageMetadata } from "@/lib/seo/metadata";
import { teamLeagues,getMatchLeague,matchPath,kickoffFormat,isCompleted,statusLabel,getUpcomingRound } from "@/lib/seo-stats/match-analysis";
import LiveMatchScore from "@/components/live-scores/LiveMatchScore";
import styles from "../../statistics/centre.module.css";

export const dynamic="force-dynamic";
type Props={params:Promise<{league:string}>};
export async function generateMetadata({params}:Props){const slug=(await params).league;const league=teamLeagues.find(x=>x.slug===slug);if(!league)notFound();return pageMetadata(league.name+" Match Analysis & Fixtures", "Browse "+league.name+" season fixtures, recent match results and statistical previews.", "/analysis/"+slug);}
export default async function LeagueAnalysis({params}:Props){
  const slug=(await params).league, league=teamLeagues.find(l=>l.slug===slug);if(!league)notFound();
  const data=await getMatchLeague(league);const season=data.season+"/"+String(data.season+1).slice(-2);
  const now=Date.now();
  const upcoming=getUpcomingRound(data.matches,now);
  return <main className={styles.page}><nav className={styles.crumbs}><Link href="/analysis">Match analysis</Link> / {league.name}</nav><header className={styles.hero}><span className={styles.eyebrow}>{season} · {league.country}</span><h1><CompetitionBadges id={league.id} country={league.country} size={42}/>{league.name} Match Analysis &amp; Fixtures</h1><p>Explore the current or next scheduled round only. Each match has its own analysis page with team form and goal statistics from matches completed before kickoff.</p></header>
  {([{name:upcoming.round ? "Matchweek · "+upcoming.round : "Upcoming fixtures",matches:upcoming.matches}]).map(group=><section className={styles.panel} key={group.name}><h2>{group.name}</h2>{!group.matches.length?<p>No upcoming round is currently scheduled.</p>:<div className={styles.tableWrap}><table className={styles.table}><thead><tr><th scope="col">Match</th><th scope="col">Kickoff</th><th scope="col">Result / status</th></tr></thead><tbody>{group.matches.map(m=><tr key={m.id}><th scope="row"><Link prefetch={false} href={matchPath(league,data.season,m)}><MatchNames home={m.home.name} away={m.away.name} homeId={m.home.id} awayId={m.away.id} homeLogo={m.home.logo} awayLogo={m.away.logo} size={24}/></Link></th><td><time dateTime={m.date}>{kickoffFormat.format(new Date(m.date))}</time></td><td>{isCompleted(m)?m.homeScore+"–"+m.awayScore:<><span>{statusLabel(m.status)}</span><LiveMatchScore fixtureId={m.id} kickoffAt={m.date}/></>}</td></tr>)}</tbody></table></div>}</section>)}
  <nav className={styles.nav}><Link href="/analysis">All leagues</Link><Link href={"/statistics/leagues/"+league.slug}>{league.name} statistics</Link><Link href="/statistics/teams">Team statistics</Link></nav></main>;
}
