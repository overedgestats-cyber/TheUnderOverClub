import Link from "next/link";
import LeagueSeasonHub from "@/components/seo/LeagueSeasonHub";
import {teamLeagues} from "@/lib/seo-stats/team-stats";
import {notFound} from "next/navigation";
import {pageMetadata} from "@/lib/seo/metadata";
import {leagueLinks,marketLinks} from "@/lib/seo-stats/navigation";
import {getCurrentEuropeanSeasonStartYear,getOver25LeagueRankings} from "@/lib/seo-stats/over25-leagues";
import LeagueMarketRanking from "@/app/stats/over-2-5-leagues/LeagueMarketRanking";
import styles from "../../centre.module.css";
export const dynamic = "force-dynamic";
type Props={params:Promise<{slug:string}>};
export async function generateMetadata({params}:Props){const {slug}=await params;const item=marketLinks.find(m=>m.slug===slug)??leagueLinks.find(l=>l.slug===slug);if(!item)return {title:"Statistics not found",robots:{index:false,follow:true}};const season=getCurrentEuropeanSeasonStartYear();if(teamLeagues.some(l=>l.slug===slug))return pageMetadata(item.name+" Statistics & Standings "+season+"/"+String(season+1).slice(-2),"Explore "+item.name+" standings, recent form, goal trends, team statistics and season fixtures.","/statistics/leagues/"+slug);return pageMetadata(item.name+" Football Statistics "+season+"/"+String(season+1).slice(-2),"Current-season completed match statistics for "+item.name+", including Over 2.5, Under 2.5, BTTS and goals per match.","/statistics/leagues/"+slug);}
export default async function LeaguePage({params}:Props){
  const {slug}=await params;const market=marketLinks.find(m=>m.slug===slug);const league=leagueLinks.find(l=>l.slug===slug);
  if(!market&&!league)notFound();
  const hubLeague=teamLeagues.find(l=>l.slug===slug);
  if(hubLeague)return <LeagueSeasonHub league={hubLeague}/>;
  const season=getCurrentEuropeanSeasonStartYear();
  const data=await getOver25LeagueRankings(season);
  const row=league?data.rankings.find(r=>r.key===league.key):undefined;
  const title=market?market.name+" — League Rankings":league!.name+" Statistics";
  const percent=(n:number)=>n.toFixed(1)+"%";
  return <main className={styles.page}>
    <nav className={styles.crumbs}><Link href="/statistics">Statistics Centre</Link> / <Link href="/statistics/leagues">League statistics</Link> / {title}</nav>
    <header className={styles.hero}><span className={styles.eyebrow}>{data.seasonLabel} · COMPLETED MATCHES</span><h1>{title}</h1><p>{market?.description??"Current-season goal trends for "+league!.name+" in "+league!.country+"."}</p></header>
    {market?<><LeagueMarketRanking rankings={data.rankings} market={market.key}/><p className={styles.note}>{data.leaguesAnalysed} leagues · {data.matchesAnalysed} completed matches · last refreshed {new Date(data.updatedAt).toLocaleDateString("en-GB",{timeZone:"Europe/Berlin"})}.</p></>:row?<><div className={styles.metrics}>{[{label:"Over 2.5 goals",value:percent(row.over25Pct)},{label:"Under 2.5 goals",value:percent(row.under25Pct)},{label:"Both teams to score",value:percent(row.bttsPct)},{label:"Average total goals",value:row.avgGoals.toFixed(2)},{label:"Average home goals",value:row.avgHomeGoals.toFixed(2)},{label:"Average away goals",value:row.avgAwayGoals.toFixed(2)}].map(m=><div className={styles.metric} key={m.label}><small>{m.label}</small><strong>{m.value}</strong></div>)}</div><section className={styles.panel}><h2>{league!.name} goal trends</h2><p>{row.over25Matches} of {row.matches} completed matches finished with at least three goals. {row.under25Matches} finished with two or fewer. Both teams scored in {percent(row.bttsPct)} of completed fixtures.</p><p>These are observed season rates, not probabilities for any specific future match.</p><p>Last refreshed {new Date(data.updatedAt).toLocaleDateString("en-GB",{timeZone:"Europe/Berlin"})}.</p></section></>:<section className={styles.panel}><h2>Data temporarily unavailable</h2><p>No completed fixtures were returned for this league.</p></section>}
    <nav className={styles.nav}>{marketLinks.map(m=><Link key={m.slug} href={"/statistics/leagues/"+m.slug} aria-current={m.slug===slug?"page":undefined}>{m.name}</Link>)}<Link href="/statistics/teams">Football team statistics</Link><Link href="/today">Today's free picks</Link></nav>
    <section><h2 className={styles.heading}>Other league statistics</h2><div className={styles.grid}>{leagueLinks.filter(l=>l.slug!==slug).map(l=><Link key={l.slug} className={styles.card} href={"/statistics/leagues/"+l.slug}><h3>{l.name}</h3><span className={styles.arrow}>View statistics →</span></Link>)}</div></section>
  </main>;
}
