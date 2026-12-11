import { CompetitionBadges, MatchNames, ClubBadge } from "@/components/football/FootballBadges";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";
import { pageMetadata,SITE_URL } from "@/lib/seo/metadata";
import { teamLeagues,getMatchLeague,getCurrentEuropeanSeasonStartYear,matchPath,teamLink,preMatchHistory,previousMeetings,canIndexMatch,isCompleted,kickoffFormat,summarize,statusLabel } from "@/lib/seo-stats/match-analysis";
import type { TeamMatch } from "@/lib/seo-stats/team-stats";
import LiveMatchScore from "@/components/live-scores/LiveMatchScore";
import styles from "../../../../statistics/centre.module.css";

export const dynamic="force-dynamic";
type Props={params:Promise<{league:string;season:string;slug:string}>};
const readMatch=cache(async(leagueSlug:string,seasonText:string,slug:string)=>{
  const league=teamLeagues.find(l=>l.slug===leagueSlug);const season=Number(seasonText),id=Number(slug.match(/-(\d+)$/)?.[1]);
  if(!league||!/^\d{4}$/.test(seasonText)||season<2026||season>getCurrentEuropeanSeasonStartYear()||!Number.isSafeInteger(id)||id<=0)notFound();
  const data=await getMatchLeague(league,season);const match=data.matches.find(m=>m.id===id);if(!match)notFound();
  const path=matchPath(league,season,match);if(path!=="/analysis/"+leagueSlug+"/"+seasonText+"/"+slug)permanentRedirect(path);
  return {league,season,data,match,path};
});
export async function generateMetadata({params}:Props){
  const p=await params,{league,data,match,path}=await readMatch(p.league,p.season,p.slug);
  const date=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Berlin",day:"numeric",month:"short",year:"numeric"}).format(new Date(match.date));
  return {...pageMetadata(match.home.name+" vs "+match.away.name+" Match Analysis | "+date,"Statistical match analysis for "+match.home.name+" vs "+match.away.name+" in "+league.name+": recent form, goals, BTTS, head-to-head and match score.",path),...(!canIndexMatch(data.matches,match)?{robots:{index:false,follow:true}}:{})};
}
const pct=(n:number,d:number)=>d?(n*100/d).toFixed(1)+"%":"—";
const avg=(n:number,d:number)=>d?(n/d).toFixed(2):"—";
function metrics(matches:TeamMatch[]){const s=summarize(matches);return [["Matches in sample",String(s.n)],["Wins / draws / losses",s.wins+" / "+s.draws+" / "+s.losses],["Goals scored per match",avg(s.gf,s.n)],["Goals conceded per match",avg(s.ga,s.n)],["Average total goals",avg(s.gf+s.ga,s.n)],["Over 2.5 goals",pct(s.over,s.n)],["Under 2.5 goals",pct(s.under,s.n)],["Over 1.5 goals",pct(s.over15,s.n)],["Under 1.5 goals",pct(s.n-s.over15,s.n)],["Over 3.5 goals",pct(s.over35,s.n)],["Under 3.5 goals",pct(s.n-s.over35,s.n)],["First-half goal",pct(s.halfGoal,s.halfSample)+" ("+s.halfSample+" sampled)"],["Points per match",avg(s.wins*3+s.draws,s.n)],["Both teams to score",pct(s.btts,s.n)],["Clean sheets",pct(s.clean,s.n)]];}
export default async function MatchPage({params}:Props){
  const p=await params,{league,season,data,match,path}=await readMatch(p.league,p.season,p.slug);
  const home=preMatchHistory(data.matches,match,match.home.id),away=preMatchHistory(data.matches,match,match.away.id);
  const h5=home.slice(0,5),a5=away.slice(0,5),hv=home.filter(m=>m.home),av=away.filter(m=>!m.home);
  const h=summarize(home),a=summarize(away);
  const columns=[metrics(home),metrics(away),metrics(hv),metrics(av)];
  const {meetings,previousSeasonAvailable}=await previousMeetings(league,season,data.matches,match);
  const name=match.home.name+" vs "+match.away.name;
  const breadcrumbs={"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:[{name:"Home",item:SITE_URL},{name:"Match analysis",item:SITE_URL+"/analysis"},{name:league.name,item:SITE_URL+"/analysis/"+league.slug},{name,item:SITE_URL+path}].map((x,i)=>({"@type":"ListItem",position:i+1,...x}))};
  return <main className={styles.page}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(breadcrumbs).replace(/</g,"\\u003c")}}/>
    <nav className={styles.crumbs} aria-label="Breadcrumb"><Link href="/">Home</Link> / <Link href="/analysis">Match analysis</Link> / <Link href={"/analysis/"+league.slug}>{league.name}</Link></nav>
    <header className={styles.hero}><span className={styles.eyebrow}><CompetitionBadges id={league.id} country={league.country} size={26}/>{league.name} · {season}/{String(season+1).slice(-2)}</span><h1><MatchNames home={match.home.name} away={match.away.name} homeId={match.home.id} awayId={match.away.id} homeLogo={match.home.logo} awayLogo={match.away.logo} size={42}/> Match Analysis</h1><p>Kickoff: <time dateTime={match.date}>{kickoffFormat.format(new Date(match.date))}</time></p>
    {isCompleted(match)?<p><strong>Full-time: {match.homeScore} – {match.awayScore}</strong></p>:<><p>{statusLabel(match.status)} · scheduled data</p><LiveMatchScore fixtureId={match.id} kickoffAt={match.date}/></>}
    <p>Historical pre-match statistics, recent form and head-to-head league results. This page is not an official pick.</p></header>
    {(!home.length||!away.length)?<section className={styles.panel}><h2>Pre-match sample</h2><p>Insufficient completed matches from this season before kickoff to make a statistical comparison. Available samples: {match.home.name} {home.length}, {match.away.name} {away.length}.</p></section>:<>
      <section className={styles.panel}><h2>{name} goal trends</h2><p>Before this fixture, {match.home.name} had played {h.n} league matches with {avg(h.gf+h.ga,h.n)} total goals per match; {h.over} finished Over 2.5 and {h.btts} saw both teams score. {match.away.name} had played {a.n} with {avg(a.gf+a.ga,a.n)} total goals per match; {a.over} finished Over 2.5 and {a.btts} saw both teams score.</p><p>These are observed historical rates, not forecasts or probabilities for this fixture.</p></section>
      <section className={styles.panel}><h2>Pre-match team statistics comparison</h2><div className={styles.tableWrap}><table className={styles.table}><thead><tr><th scope="col">Metric</th><th scope="col"><ClubBadge id={match.home.id} size={24}/>{match.home.name} overall</th><th scope="col"><ClubBadge id={match.away.id} size={24}/>{match.away.name} overall</th><th scope="col">Home team at home</th><th scope="col">Away team away</th></tr></thead><tbody>{columns[0].map(([label],i)=><tr key={label}><th scope="row">{label}</th>{columns.map((col,j)=><td key={j}>{col[i][1]}</td>)}</tr>)}</tbody></table></div></section>
    </>}
    {([{name:match.home.name,rows:h5},{name:match.away.name,rows:a5}]).map(t=><section className={styles.panel} key={t.name}><h2>{t.name} last five league matches before kickoff</h2>{t.rows.length?<div className={styles.tableWrap}><table className={styles.table}><thead><tr><th scope="col">Opponent</th><th scope="col">Date</th><th scope="col">Venue</th><th scope="col">Score (team–opponent)</th><th scope="col">Result</th></tr></thead><tbody>{t.rows.map(m=><tr key={m.id}><th scope="row"><ClubBadge id={m.opponentId}/>{m.opponent}</th><td>{kickoffFormat.format(new Date(m.date))}</td><td>{m.home?"Home":"Away"}</td><td>{m.scored}–{m.conceded}</td><td>{m.scored>m.conceded?"W":m.scored===m.conceded?"D":"L"}</td></tr>)}</tbody></table></div>:<p>No completed matches before kickoff in this season.</p>}</section>)}
    <section className={styles.panel}><h2>{name} head-to-head results</h2><p>Previous meetings in this league from {previousSeasonAvailable?"the current and previous seasons":"the current season (previous-season data unavailable)"} before the fixture.</p>{meetings.length?<div className={styles.tableWrap}><table className={styles.table}><thead><tr><th scope="col">Match</th><th scope="col">Date</th><th scope="col">Final score</th></tr></thead><tbody>{meetings.map(m=><tr key={m.id}><th scope="row"><MatchNames home={m.home.name} away={m.away.name} homeId={m.home.id} awayId={m.away.id} homeLogo={m.home.logo} awayLogo={m.away.logo} size={24}/></th><td>{kickoffFormat.format(new Date(m.date))}</td><td>{m.homeScore}–{m.awayScore}</td></tr>)}</tbody></table></div>:<p>No prior meetings found in the covered league sample.</p>}</section>
    <p className={styles.note}>Source: API-Football. Domestic league matches only. For completed fixtures, team form excludes the fixture itself and all later games. Public analysis does not reveal official member-only selections.</p>
    <nav className={styles.nav}><Link href={teamLink(league,match.home)}>{match.home.name} team statistics</Link><Link href={teamLink(league,match.away)}>{match.away.name} team statistics</Link><Link href={"/analysis/"+league.slug}>More {league.name} matches</Link><Link href="/predictions">Official free prediction archive</Link></nav>
  </main>;
}
