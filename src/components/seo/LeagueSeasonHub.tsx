import { CompetitionBadges, ClubBadge } from "@/components/football/FootballBadges";
import Link from "next/link";
import { unstable_cache } from "next/cache";
import { getStandings, getPlayerLeaders } from "@/lib/api-football/client";
import { getMatchLeague, isCompleted, kickoffFormat, teamLink, getUpcomingRound } from "@/lib/seo-stats/match-analysis";
import { teamLeagues, type TeamLeague } from "@/lib/seo-stats/team-stats";
import styles from "@/app/statistics/centre.module.css";
import SeasonTabs from "./SeasonTabs";
import AdvancedLeagueStats from "./AdvancedLeagueStats";
import { ClubCards, MatchCards } from "./SeasonCards";
import { buildClubCards, buildMatchCards } from "@/lib/seo-stats/season-cards";

const cachedStandings=unstable_cache(async(id:number,season:number)=>{
  const rows=await getStandings(id,season);
  if(!rows.length)throw new Error("Standings unavailable");
  return rows.sort((a,b)=>a.rank-b.rank);
},["public-season-hub-standings-v1"],{revalidate:10800});
const playerLeaders=unstable_cache(async(id:number,season:number,metric:"topscorers"|"topassists")=>{
 const rows=await getPlayerLeaders(id,season,metric);
 if(!rows.length)throw new Error("Player leaders unavailable");
 return rows.slice(0,10).map(p=>{const s=p.statistics?.find(s=>s.league?.id===id);return {id:p.player.id,name:p.player.name,photo:p.player.photo,club:s?.team?.name??"—",clubId:s?.team?.id??null,played:s?.games?.appearences??null,value:metric==="topscorers"?s?.goals?.total??null:s?.goals?.assists??null}}).filter(p=>p.value!==null);
},["public-player-leaders-v2"],{revalidate:43200});
const pct=(n:number,d:number)=>d?(100*n/d).toFixed(1)+"%":"—";
const avg=(n:number,d:number)=>d?(n/d).toFixed(2):"—";
export default async function LeagueSeasonHub({league}:{league:TeamLeague}){
  const data=await getMatchLeague(league);
  const [standings,scorers,assists]=await Promise.all([cachedStandings(league.id,data.season).catch(()=>null),playerLeaders(league.id,data.season,"topscorers").catch(()=>null),playerLeaders(league.id,data.season,"topassists").catch(()=>null)]);
  const complete=data.matches.filter(isCompleted);
  const total=complete.length;
  const goals=complete.map(m=>m.homeScore!+m.awayScore!);
  const over=goals.filter(g=>g>=3).length;
  const btts=complete.filter(m=>m.homeScore!>0&&m.awayScore!>0).length;
  const clubs=[...new Map(data.matches.flatMap(m=>[m.home,m.away]).map(t=>[t.id,t])).values()].sort((a,b)=>a.name.localeCompare(b.name));
  const season=data.season+"/"+String(data.season+1).slice(-2);
  const now=Date.now();
  const upcomingRound=getUpcomingRound(data.matches,now);
  const next=upcomingRound.matches;
  const recent=complete.slice(-40).reverse();
  const clubCards=buildClubCards(data,standings);
  const halfMatches=complete.filter(m=>typeof m.firstHalfGoals==="number");
  const halfGoal=halfMatches.filter(m=>(m.firstHalfGoals??0)>0).length;
  const scorelines=new Map<string,number>();
  for(const m of complete){const score=m.homeScore+"–"+m.awayScore;scorelines.set(score,(scorelines.get(score)??0)+1)}
  const frequentScores=[...scorelines].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,8);
  const monthFmt=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Berlin",year:"numeric",month:"2-digit"});
  const buckets=new Map<string,typeof complete>();
  for(const m of complete){const key=monthFmt.format(new Date(m.date));const arr=buckets.get(key)??[];arr.push(m);buckets.set(key,arr);}
  const profile=[["Over 1.5 goals",goals.filter(g=>g>=2).length],["Under 1.5 goals",goals.filter(g=>g<2).length],["Over 2.5 goals",over],["Under 2.5 goals",total-over],["Over 3.5 goals",goals.filter(g=>g>=4).length],["Under 3.5 goals",goals.filter(g=>g<4).length],["Both teams to score",btts],["At least one clean sheet",total-btts],["Home wins",complete.filter(m=>m.homeScore!>m.awayScore!).length],["Draws",complete.filter(m=>m.homeScore===m.awayScore).length],["Away wins",complete.filter(m=>m.homeScore!<m.awayScore!).length]] as const;
  const form=(id:number)=>complete.filter(m=>m.home.id===id||m.away.id===id).slice(-5).map(m=>{const h=m.home.id===id;const a=h?m.homeScore!:m.awayScore!,b=h?m.awayScore!:m.homeScore!;return a>b?"W":a===b?"D":"L"});
  const color=(x:string)=>x==="W"?"#167c48":x==="L"?"#9d3542":"#55636d";
  return <main className={styles.page}>
    <nav className={styles.crumbs} aria-label="Breadcrumb"><Link href="/statistics">Football statistics</Link> / <Link href="/statistics/leagues">Leagues</Link> / {league.name}</nav>
    <nav className={styles.nav} aria-label="League season hubs">{teamLeagues.map(l=><Link key={l.id} href={"/statistics/leagues/"+l.slug} aria-current={l.id===league.id?"page":undefined}>{l.name}</Link>)}</nav>
    <header className={styles.hero}><span className={styles.eyebrow}>{league.country} · {season} · SEASON HUB</span><h1><CompetitionBadges id={league.id} country={league.country} size={42}/>{league.name} Statistics &amp; Season Hub</h1><p>Current-season league standings, recent form, goal trends, club statistics and match analysis.</p></header>
    <SeasonTabs sections={[{id:"overview",label:"Overview",content:<>    <section className={styles.panel}><h2>Season overview</h2>{standings?.[0]&&<p><strong><ClubBadge id={standings[0].team.id} size={24}/>{standings[0].team.name}</strong> lead the table with {standings[0].points} points from {standings[0].all.played} matches.</p>}<div className={styles.metrics}>{[["Clubs",String(clubs.length)],["Completed fixtures",total+" / "+data.matches.length],["Goals per match",avg(goals.reduce((a,b)=>a+b,0),total)],["Over 2.5",pct(over,total)],["BTTS",pct(btts,total)],["Season completed",pct(total,data.matches.length)]].map(([label,value])=><div key={label} className={styles.metric}><small>{label}</small><strong>{value}</strong></div>)}</div><progress aria-label="Season completion" value={total} max={data.matches.length} style={{width:"100%",marginTop:16,accentColor:"#00e676"}}/></section>
    <section className={styles.panel}><h2>League goal profile</h2><p>{total} completed league matches. Percentages describe recorded outcomes, not forecasts.</p><div className={styles.grid}>{profile.map(([label,count])=><div key={label}><div style={{display:"flex",justifyContent:"space-between",gap:12}}><span>{label}</span><strong>{pct(count,total)}</strong></div><progress aria-label={label} value={count} max={total||1} style={{width:"100%",accentColor:"#00e676"}}/></div>)}</div><p>First-half goal in {pct(halfGoal,halfMatches.length)} of {halfMatches.length} matches with recorded half-time scores.</p></section>
</>},{id:"matches",label:"Matches",content:<section className={styles.panel}><h2>Matchweek previews &amp; results</h2>{upcomingRound.round&&<p>{upcomingRound.round}</p>}<MatchCards matches={buildMatchCards(data,[...new Map([...next,...recent].map(m=>[m.id,m])).values()],standings)} referenceTime={now}/><nav className={styles.nav}><Link href={"/analysis/"+league.slug}>View current or upcoming round</Link></nav></section>},{id:"standings",label:"Table",content:<section className={styles.panel}><h2>{league.name} standings</h2>{standings?<div className={styles.tableWrap}><table className={styles.table}><thead><tr>{["Pos","Club","P","W","D","L","GF","GA","GD","Pts","Last 5"].map(h=><th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{standings.map(r=><tr key={r.team.id}><td>{r.rank}</td><th scope="row"><Link href={teamLink(league,r.team)}><ClubBadge id={r.team.id} size={24}/>{r.team.name}</Link></th><td>{r.all.played}</td><td>{r.all.win??"—"}</td><td>{r.all.draw??"—"}</td><td>{r.all.lose??"—"}</td><td>{r.all.goals?.for??"—"}</td><td>{r.all.goals?.against??"—"}</td><td>{r.goalsDiff??"—"}</td><td><strong>{r.points}</strong></td><td><span style={{display:"inline-flex",gap:3}}>{form(r.team.id).map((v,i)=><span key={i} style={{background:color(v),color:"white",padding:"2px 6px",borderRadius:4,fontSize:12}}>{v}</span>)}</span></td></tr>)}</tbody></table></div>:<p>Official standings temporarily unavailable.</p>}<p>Official table from API-Football. Form uses completed league matches, oldest to newest; W = win, D = draw, L = loss. Standings refresh every three hours.</p></section>},{id:"trends",label:"Trends",content:<>    <section className={styles.panel}><h2>Monthly season trends</h2><p>Over 2.5 and BTTS rates by calendar month, using completed matches only. Current month may be incomplete.</p><div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Month</th><th>Matches</th><th>Goals / match</th><th>Over 2.5</th><th>BTTS</th></tr></thead><tbody>{[...buckets].map(([month,ms])=>{const o=ms.filter(m=>m.homeScore!+m.awayScore!>=3).length,b=ms.filter(m=>m.homeScore!>0&&m.awayScore!>0).length;return <tr key={month}><th scope="row">{month}</th><td>{ms.length}</td><td>{avg(ms.reduce((s,m)=>s+m.homeScore!+m.awayScore!,0),ms.length)}</td>{[[o,"#00e676"],[b,"#70b8f5"]].map(([n,c],i)=><td key={i}><div>{pct(Number(n),ms.length)}</div><div style={{width:100,marginLeft:"auto",height:6,background:"#2a404b",borderRadius:4}}><div style={{height:6,width:pct(Number(n),ms.length),background:String(c),borderRadius:4}}/></div></td>)}</tr>})}</tbody></table></div></section>
<section className={styles.panel}><h2>Most frequent final scorelines</h2><p>Home–away scores, {total} completed matches.</p>{frequentScores.map(([score,count])=><div key={score} style={{display:"grid",gridTemplateColumns:"65px 1fr 85px",alignItems:"center",gap:12,margin:"10px 0"}}><strong>{score}</strong><progress style={{width:"100%",accentColor:"#00e676"}} value={count} max={total||1} aria-label={score}/><span>{count} · {pct(count,total)}</span></div>)}</section><AdvancedLeagueStats league={league.slug}/></>},{id:"teams",label:"Teams",content:<section className={styles.panel}><h2>{league.name} clubs</h2><ClubCards clubs={clubCards}/><nav className={styles.nav} style={{marginTop:16}}><Link href="/statistics/compare">Compare two football teams</Link></nav></section>},{id:"leaders",label:"Leaders",content:<><section className={styles.panel}><h2>Team statistical leaders</h2><div className={styles.grid}>{([{label:"Most goals per match",key:"goals"},{label:"Highest BTTS rate",key:"btts"},{label:"Most clean sheets (%)",key:"clean"}] as const).map(item=>{const measure=(t:typeof clubCards[number])=>item.key==="goals"?(t.sample.gf+t.sample.ga)/t.sample.n:t.sample[item.key]/t.sample.n;const sorted=clubCards.filter(t=>t.sample.n>0).sort((a,b)=>measure(b)-measure(a)).slice(0,5);return <div key={item.key}><h3>{item.label}</h3>{sorted.map(t=><p key={t.id}><Link href={t.path}><ClubBadge id={t.id} size={24}/>{t.name}</Link> · {item.key==="goals"?measure(t).toFixed(2):(100*measure(t)).toFixed(1)+"%"} ({t.sample.n} matches)</p>)}</div>})}</div></section>{[{label:"Top scorers",rows:scorers,metric:"Goals"},{label:"Top assists",rows:assists,metric:"Assists"}].map(g=><section className={styles.panel} key={g.label}><h2>{g.label}</h2>{g.rows?.length?<div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Player</th><th>Club</th><th>Appearances</th><th>{g.metric}</th></tr></thead><tbody>{g.rows.map(p=><tr key={p.id}><th scope="row">{p.name}</th><td><ClubBadge id={p.clubId}/>{p.club}</td><td>{p.played??"—"}</td><td>{p.value}</td></tr>)}</tbody></table></div>:<p>Player data is temporarily unavailable for this competition.</p>}</section>)}</>}]}/>
    <p className={styles.note}>Source: API-Football. Fixture snapshot updated {kickoffFormat.format(new Date(data.updatedAt))}. Statistics exclude incomplete games. All displayed kickoff times use CET/CEST.</p>
    <nav className={styles.nav}><Link href="/statistics/leagues/over-2-5">Over 2.5 league rankings</Link><Link href="/statistics/leagues/under-2-5">Under 2.5 league rankings</Link><Link href="/statistics/leagues/btts">BTTS league rankings</Link><Link href="/statistics/teams">All team statistics</Link></nav>
  </main>;
}
