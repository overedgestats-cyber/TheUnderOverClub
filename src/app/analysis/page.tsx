import { CompetitionBadges } from "@/components/football/FootballBadges";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo/metadata";
import { getMatchDirectory, getUpcomingRound } from "@/lib/seo-stats/match-analysis";
import {MatchCards} from "@/components/seo/SeasonCards";
import {buildMatchCards} from "@/lib/seo-stats/season-cards";
import styles from "../statistics/centre.module.css";

export const dynamic="force-dynamic";
export const metadata=pageMetadata("Football Match Analysis | Fixtures, Form & Live Scores","Explore football match analysis, fixtures, pre-match goal statistics and live scores across 15 European domestic leagues.","/analysis");
export default async function AnalysisPage(){
  const {groups,partial}=await getMatchDirectory();
  const now=Date.now();
  return <main className={styles.page}>
    <nav className={styles.crumbs} aria-label="Breadcrumb"><Link href="/">Home</Link> / Match analysis</nav>
    <header className={styles.hero}><span className={styles.eyebrow}>15 EUROPEAN LEAGUES</span><h1>Football Match Analysis &amp; Live Scores</h1><p>Explore the current or next scheduled round in each league and compare team form, goals and head-to-head league records. Public match statistics are separate from our official predictions.</p></header>
    {partial&&<p className={styles.note}>Some league schedules are temporarily unavailable.</p>}
    <nav className={styles.nav} aria-label="League match schedules">{groups.map(g=><Link key={g.league.id} href={"/analysis/"+g.league.slug}><CompetitionBadges id={g.league.id} country={g.league.country} size={22}/>{g.league.name}</Link>)}</nav>
    {groups.map(g=>{
      const round=getUpcomingRound(g.matches,now);
      const shown=round.matches;
      return <section className={styles.panel} key={g.league.id}><h2><CompetitionBadges id={g.league.id} country={g.league.country} size={32}/>{g.league.name} match analysis</h2>{round.round&&<p>{round.round}</p>}{shown.length?<MatchCards matches={buildMatchCards(g,shown)} referenceTime={now}/>:<p>No upcoming round is currently scheduled.</p>}<nav className={styles.nav}><Link href={"/analysis/"+g.league.slug}>View {g.league.name} round</Link></nav></section>
    })}
    <nav className={styles.nav}><Link href="/predictions">Official football predictions archive</Link><Link href="/statistics/teams">Football team statistics</Link><Link href="/statistics/leagues">Football league statistics</Link></nav>
    <p className={styles.note}>Source: API-Football. Fixture schedules refresh periodically; live scores update during matches. Historical statistics are not guarantees of future outcomes.</p>
  </main>;
}
