import { MatchNames, CompetitionBadges, ClubBadge } from "@/components/football/FootballBadges";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo/metadata";
import { getRecentPublicMarketPicks, getPublicFreePicks } from "@/lib/free-picks/public-free-picks";
import { predictionPath, predictionResultLabels, predictionScore } from "@/lib/free-picks/prediction-url";
import { getSofiaDate } from "@/lib/time/sofia";
import { getTeamDirectory, teamPath, summarize } from "@/lib/seo-stats/team-stats";
import { getMatchDirectory, matchPath, preMatchHistory, kickoffFormat } from "@/lib/seo-stats/match-analysis";
import styles from "@/app/statistics/centre.module.css";

type Market = "over-2-5" | "under-2-5" | "btts";
const configs = {
  "over-2-5": {
    name: "Over 2.5 Goals", title: "Over 2.5 Goals Predictions & Football Statistics",
    description: "Explore published Over 2.5 football predictions, recent results, team goal trends and upcoming fixture analysis.",
    explanation: "Over 2.5 means at least three goals in a match. Historical rates count completed matches with a combined score of three or more.",
    guide: "over-2-5-goals", key: "over", selection: "over_2_5",
  },
  "under-2-5": {
    name: "Under 2.5 Goals", title: "Under 2.5 Goals Predictions & Football Statistics",
    description: "Browse published Under 2.5 football predictions, historical results, low-scoring team trends and upcoming match analysis.",
    explanation: "Under 2.5 means no more than two goals in a match. Historical rates count completed matches ending with zero, one or two goals.",
    guide: "under-2-5-goals", key: "under", selection: "under_2_5",
  },
  btts: {
    name: "BTTS", title: "BTTS Predictions & Both Teams to Score Analysis",
    description: "Explore both teams to score statistics, scoring and clean sheet trends and upcoming match analysis. Official BTTS predictions remain member-only.",
    explanation: "Both teams to score (BTTS Yes) means each side scores at least once. BTTS No means at least one side fails to score. Historical BTTS rates describe completed fixtures.",
    guide: "btts-betting", key: "btts", selection: null,
  },
} as const;
export function marketMetadata(market: Market) {
  const c=configs[market];
  return pageMetadata(c.title,c.description,"/predictions/"+market);
}
const pct=(n:number,d:number)=>d?(100*n/d).toFixed(1)+"%":"—";
function trend(matches: Parameters<typeof summarize>[0], market: Market) {
  const s=summarize(matches);
  return {count:s[configs[market].key],n:s.n,scored:s.gf,conceded:s.ga,clean:s.clean,blank:s.blank};
}
export default async function MarketPage({market}:{market:Market}) {
  const c=configs[market], today=getSofiaDate();
  const [directory,fixtures,publicDay,history]=await Promise.all([
    getTeamDirectory().catch(()=>null),getMatchDirectory().catch(()=>null),
    c.selection?getPublicFreePicks(today).catch(()=>null):Promise.resolve(null),
    c.selection?getRecentPublicMarketPicks(c.selection,today).catch(()=>null):Promise.resolve(null),
  ]);
  const todays=publicDay?.picks.filter(p=>p.selection.toLowerCase().replace(/_/g," ").startsWith(market==="over-2-5"?"over":"under"))??[];
  const previous=history?.filter(p=>p.date<today)??[];
  const groups=directory?.groups??[];
  const now=Date.now();
  const upcoming=(fixtures?.groups??[]).flatMap(g=>g.matches.filter(m=>m.status==="NS"&&Date.parse(m.date)>=now&&Date.parse(m.date)<=now+3*86400000).map(m=>({g,m}))).sort((a,b)=>Date.parse(a.m.date)-Date.parse(b.m.date)).slice(0,24);
  return <main className={styles.page}>
    <nav className={styles.crumbs} aria-label="Breadcrumb"><Link href="/">Home</Link> / <Link href="/predictions">Football predictions</Link> / {c.name}</nav>
    <header className={styles.hero}><span className={styles.eyebrow}>FOOTBALL PREDICTIONS &amp; ANALYSIS</span><h1>{c.title}</h1><p>{c.description}</p></header>
    <nav className={styles.nav} aria-label="Prediction markets">{(Object.keys(configs) as Market[]).map(k=><Link key={k} href={"/predictions/"+k} aria-current={k===market?"page":undefined}>{configs[k].name}</Link>)}</nav>
    <section className={styles.panel}><h2>{c.selection?"Today's published "+c.name+" predictions":"BTTS prediction coverage"}</h2>
      {c.selection?(publicDay?(todays.length?<div className={styles.tableWrap}><table className={styles.table}><thead><tr><th scope="col">Match</th><th scope="col">Published selection</th><th scope="col">Published odds</th><th scope="col">Result</th></tr></thead><tbody>{todays.map(p=><tr key={p.id}><th scope="row"><Link href={predictionPath(p)}><MatchNames home={p.home} away={p.away} homeLogo={p.homeLogo} awayLogo={p.awayLogo} size={24}/> prediction</Link></th><td>{p.selection}</td><td>{p.odds?.toFixed(2)??"—"}</td><td>{predictionResultLabels[p.resultStatus]}</td></tr>)}</tbody></table></div>:<p>No public {c.name} predictions have been published for this publication date.</p>):<p>Published picks are temporarily unavailable.</p>):<p>Our free predictions cover Over/Under 2.5 only. This page provides public BTTS statistics and match analysis; official BTTS selections are available on the member-only board. Historical scoring rates are not official predictions.</p>}
      <nav className={styles.nav}><Link href="/today">Today's free football predictions</Link><Link href="/paid-picks">Premium Picks board</Link></nav>
    </section>
    {c.selection&&<section className={styles.panel}><h2>Recent published {c.name} results</h2>{previous.length?<div className={styles.tableWrap}><table className={styles.table}><thead><tr><th scope="col">Match</th><th scope="col">Publication date</th><th scope="col">Score</th><th scope="col">Result</th></tr></thead><tbody>{previous.map(p=><tr key={p.id}><th scope="row"><Link href={predictionPath(p)}><MatchNames home={p.home} away={p.away} homeLogo={p.homeLogo} awayLogo={p.awayLogo} size={24}/></Link></th><td>{p.date}</td><td>{predictionScore(p)??"—"}</td><td>{predictionResultLabels[p.resultStatus]}</td></tr>)}</tbody></table></div>:<p>{history?"No earlier public records in this market.":"History temporarily unavailable."}</p>}</section>}
    <section className={styles.panel}><h2>Upcoming fixtures: {c.name} historical trends</h2><p>Compare the two teams' completed domestic league matches before kickoff. The percentages are observed frequencies, not predictions or recommendations for the listed fixtures.</p>
    {upcoming.length?<div className={styles.tableWrap}><table className={styles.table}><thead><tr><th scope="col">Match</th><th scope="col">Kickoff</th><th scope="col">Home team overall</th><th scope="col">Away team overall</th></tr></thead><tbody>{upcoming.map(({g,m})=>{const h=trend(preMatchHistory(g.matches,m,m.home.id),market),a=trend(preMatchHistory(g.matches,m,m.away.id),market);return <tr key={m.id}><th scope="row"><Link href={matchPath(g.league,g.season,m)} prefetch={false}><MatchNames home={m.home.name} away={m.away.name} homeId={m.home.id} awayId={m.away.id} homeLogo={m.home.logo} awayLogo={m.away.logo}/></Link><br/><small><CompetitionBadges id={g.league.id} country={g.league.country} size={20}/>{g.league.name}</small></th><td>{kickoffFormat.format(new Date(m.date))}</td><td>{pct(h.count,h.n)} ({h.n})</td><td>{pct(a.count,a.n)} ({a.n})</td></tr>})}</tbody></table></div>:<p>No scheduled fixtures available in the next three days.</p>}
    <nav className={styles.nav}><Link href="/analysis">All football fixtures and match analysis</Link></nav></section>
    <section className={styles.panel}><h2>{c.name} team statistics by league</h2><p>Teams are listed alphabetically within their league. Rates use completed season matches only; sample sizes are shown for context.</p>
    {groups.map(g=><div key={g.league.id} style={{marginTop:20}}><h3><CompetitionBadges id={g.league.id} country={g.league.country} size={30}/>{g.league.name}</h3><div className={styles.tableWrap}><table className={styles.table}><thead><tr><th scope="col">Team</th><th scope="col">Played</th><th scope="col">{c.name} rate</th>{market==="btts"?<><th scope="col">Clean sheets</th><th scope="col">Failed to score</th></>:<><th scope="col">Home rate</th><th scope="col">Away rate</th></>}</tr></thead><tbody>{g.teams.map(t=>{const s=trend(t.matches,market),h=trend(t.matches.filter(m=>m.home),market),a=trend(t.matches.filter(m=>!m.home),market);return <tr key={t.id}><th scope="row"><Link href={teamPath(t)} prefetch={false}><ClubBadge id={t.id}/>{t.name}</Link></th><td>{s.n}</td><td>{pct(s.count,s.n)}</td>{market==="btts"?<><td>{pct(s.clean,s.n)}</td><td>{pct(s.blank,s.n)}</td></>:<><td>{pct(h.count,h.n)} ({h.n})</td><td>{pct(a.count,a.n)} ({a.n})</td></>}</tr>})}</tbody></table></div></div>)}
    {!groups.length&&<p>Team statistics temporarily unavailable.</p>}
    {(directory?.partial||fixtures?.partial)&&<p className={styles.note}>Some league data is temporarily unavailable.</p>}
    <nav className={styles.nav}><Link href={"/statistics/leagues/"+market}>{c.name} league statistics</Link><Link href="/statistics/teams">All team statistics</Link></nav></section>
    <section className={styles.panel}><h2>What does {c.name} mean?</h2><p>{c.explanation}</p><p>Source: API-Football, completed domestic league fixtures. Team and fixture data are refreshed periodically. Published picks come from the original public records; historical statistics are not guarantees of future results.</p><nav className={styles.nav}><Link href={"/guides/"+c.guide}>Read the {c.name} guide</Link><Link href="/statistics">Prediction results and ROI</Link></nav></section>
  </main>;
}
