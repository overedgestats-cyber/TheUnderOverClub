import Link from "next/link";
import { notFound } from "next/navigation";
import { pageMetadata } from "@/lib/seo/metadata";
import { teamLeagues,getMatchLeague,matchPath,kickoffFormat,isCompleted,statusLabel } from "@/lib/seo-stats/match-analysis";
import LiveMatchScore from "@/components/live-scores/LiveMatchScore";
import styles from "../../statistics/centre.module.css";

export const dynamic="force-dynamic";
type Props={params:Promise<{league:string}>};
export async function generateMetadata({params}:Props){const slug=(await params).league;const league=teamLeagues.find(x=>x.slug===slug);if(!league)notFound();return pageMetadata(league.name+" Match Analysis & Fixtures", "Browse "+league.name+" season fixtures, recent match results and statistical previews.", "/analysis/"+slug);}
export default async function LeagueAnalysis({params}:Props){
  const slug=(await params).league, league=teamLeagues.find(l=>l.slug===slug);if(!league)notFound();
  const data=await getMatchLeague(league);const season=data.season+"/"+String(data.season+1).slice(-2);
  const now=Date.now();
  const upcoming=data.matches.filter(m=>Date.parse(m.date)>=now-8*3600000);
  const past=data.matches.filter(m=>Date.parse(m.date)<now-8*3600000).reverse();
  return <main className={styles.page}><nav className={styles.crumbs}><Link href="/analysis">Match analysis</Link> / {league.name}</nav><header className={styles.hero}><span className={styles.eyebrow}>{season} · {league.country}</span><h1>{league.name} Match Analysis &amp; Fixtures</h1><p>Explore the complete season fixture schedule. Each match has its own analysis page with team form and goal statistics from matches completed before kickoff.</p></header>
  {([{name:"Upcoming fixtures",matches:upcoming},{name:"Previous fixtures",matches:past}]).map(group=><section className={styles.panel} key={group.name}><h2>{group.name}</h2>{!group.matches.length?<p>No fixtures in this section.</p>:<div className={styles.tableWrap}><table className={styles.table}><thead><tr><th scope="col">Match</th><th scope="col">Kickoff</th><th scope="col">Result / status</th></tr></thead><tbody>{group.matches.map(m=><tr key={m.id}><th scope="row"><Link prefetch={false} href={matchPath(league,data.season,m)}>{m.home.name} vs {m.away.name}</Link></th><td><time dateTime={m.date}>{kickoffFormat.format(new Date(m.date))}</time></td><td>{isCompleted(m)?m.homeScore+"–"+m.awayScore:<><span>{statusLabel(m.status)}</span><LiveMatchScore fixtureId={m.id} kickoffAt={m.date}/></>}</td></tr>)}</tbody></table></div>}</section>)}
  <nav className={styles.nav}><Link href="/analysis">All leagues</Link><Link href={"/statistics/leagues/"+league.slug}>{league.name} statistics</Link><Link href="/statistics/teams">Team statistics</Link></nav></main>;
}
