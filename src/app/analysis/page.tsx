import Link from "next/link";
import { pageMetadata } from "@/lib/seo/metadata";
import { getMatchDirectory, matchPath, kickoffFormat, isCompleted } from "@/lib/seo-stats/match-analysis";
import LiveMatchScore from "@/components/live-scores/LiveMatchScore";
import styles from "../statistics/centre.module.css";

export const dynamic="force-dynamic";
export const metadata=pageMetadata("Football Match Analysis | Fixtures, Form & Live Scores","Explore football match analysis, fixtures, pre-match goal statistics and live scores from the Premier League, La Liga, Serie A, Bundesliga and Ligue 1.","/analysis");
export default async function AnalysisPage(){
  const {groups,partial}=await getMatchDirectory();
  const now=Date.now();
  return <main className={styles.page}>
    <nav className={styles.crumbs} aria-label="Breadcrumb"><Link href="/">Home</Link> / Match analysis</nav>
    <header className={styles.hero}><span className={styles.eyebrow}>TOP FIVE EUROPEAN LEAGUES</span><h1>Football Match Analysis &amp; Live Scores</h1><p>Explore upcoming fixtures and recent results, compare team form, goals and head-to-head league records. Public match statistics are separate from our official predictions.</p></header>
    {partial&&<p className={styles.note}>Some league schedules are temporarily unavailable.</p>}
    <nav className={styles.nav} aria-label="League match schedules">{groups.map(g=><Link key={g.league.id} href={"/analysis/"+g.league.slug}>{g.league.name}</Link>)}</nav>
    {groups.map(g=>{
      const upcoming=g.matches.filter(m=>Date.parse(m.date)>=now-8*3600000&&Date.parse(m.date)<=now+7*86400000&&!["PST","CANC","ABD","TBD"].includes(m.status));
      const recent=g.matches.filter(m=>isCompleted(m)&&Date.parse(m.date)<now-8*3600000).slice(-5).reverse();
      const shown=[...upcoming,...recent];
      return <section className={styles.panel} key={g.league.id}><h2>{g.league.name} match analysis</h2>{shown.length?<div className={styles.tableWrap}><table className={styles.table}><thead><tr><th scope="col">Match</th><th scope="col">Kickoff</th><th scope="col">Score</th></tr></thead><tbody>{shown.map(m=><tr key={m.id}><th scope="row"><Link prefetch={false} href={matchPath(g.league,g.season,m)}>{m.home.name} vs {m.away.name}</Link></th><td><time dateTime={m.date}>{kickoffFormat.format(new Date(m.date))}</time></td><td>{isCompleted(m)?m.homeScore+"–"+m.awayScore:<LiveMatchScore fixtureId={m.id} kickoffAt={m.date}/>}</td></tr>)}</tbody></table></div>:<p>No recent or upcoming matches in this window.</p>}<nav className={styles.nav}><Link href={"/analysis/"+g.league.slug}>Full {g.league.name} fixture schedule</Link></nav></section>
    })}
    <nav className={styles.nav}><Link href="/predictions">Official football predictions archive</Link><Link href="/statistics/teams">Football team statistics</Link><Link href="/statistics/leagues">Football league statistics</Link></nav>
    <p className={styles.note}>Source: API-Football. Fixture schedules refresh periodically; live scores update during matches. Historical statistics are not guarantees of future outcomes.</p>
  </main>;
}
