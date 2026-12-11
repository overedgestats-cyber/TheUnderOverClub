import { ClubBadge, CompetitionBadges } from "@/components/football/FootballBadges";
import Link from "next/link";
import {getTeamDirectory,teamPath} from "@/lib/seo-stats/team-stats";
import {getMatchDirectory,matchPath,kickoffFormat} from "@/lib/seo-stats/match-analysis";
import {getFreePredictionSitemapEntries} from "@/lib/free-picks/public-free-picks";
import {predictionPath} from "@/lib/free-picks/prediction-url";
import {leagueLinks} from "@/lib/seo-stats/navigation";
import styles from "../statistics/centre.module.css";
export const dynamic="force-dynamic";
export const metadata={title:"Search football teams, leagues and matches",robots:{index:false,follow:true}};
const normalize=(s:string)=>s.normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
export default async function SearchPage({searchParams}:{searchParams:Promise<{q?:string|string[]}>}){
 const raw=(await searchParams).q;
 const q=(typeof raw==="string"?raw:"").trim().slice(0,100);
 const words=normalize(q).split(" ").filter(Boolean);
 const matches=(s:string)=>words.every(w=>normalize(s).includes(w));
 const [teams,fixtures,picks]=words.length?await Promise.all([getTeamDirectory().catch(()=>null),getMatchDirectory().catch(()=>null),getFreePredictionSitemapEntries().catch(()=>null)]):[null,null,null];
 type SearchRow={name:string;path:string;detail:string;art?:React.ReactNode};
 const clubs:SearchRow[]=teams?.groups.flatMap(g=>g.teams.filter(t=>matches(t.name+" "+g.league.name+" "+g.league.country)).map(t=>({name:t.name,path:teamPath(t),detail:g.league.name,art:<ClubBadge id={t.id} logo={t.logo} size={30}/>})))??[];
 const leagues:SearchRow[]=words.length?leagueLinks.filter(l=>matches(l.name+" "+l.country)).map(l=>({name:l.name,path:"/statistics/leagues/"+l.slug,detail:l.country,art:<CompetitionBadges slug={l.slug} country={l.country} size={30}/>})): [];
 const now=Date.now();
 const games:SearchRow[]=(fixtures?.groups.flatMap(g=>g.matches.filter(m=>matches(m.home.name+" vs "+m.away.name+" "+g.league.name+" "+m.date)).map(m=>({name:m.home.name+" vs "+m.away.name,path:matchPath(g.league,g.season,m),detail:g.league.name+" · "+kickoffFormat.format(new Date(m.date)),time:Date.parse(m.date),art:<><ClubBadge id={m.home.id} logo={m.home.logo} size={24}/><ClubBadge id={m.away.id} logo={m.away.logo} size={24}/><CompetitionBadges id={g.league.id} country={g.league.country} size={22}/></>})))??[]).sort((a,b)=>Math.abs(a.time-now)-Math.abs(b.time-now));
 const predictions:SearchRow[]=(picks??[]).filter(p=>matches(p.home+" vs "+p.away+" "+p.date)).sort((a,b)=>b.date.localeCompare(a.date)).map(p=>({name:p.home+" vs "+p.away,path:predictionPath(p),detail:p.date+" · Published free prediction"}));
 const groups=[{name:"Leagues",rows:leagues},{name:"Teams",rows:clubs},{name:"Fixtures",rows:games},{name:"Free predictions",rows:predictions}];
 return <main className={styles.page}><header className={styles.hero}><h1>Football Search</h1><p>Find teams, leagues, fixtures and published free predictions. Fixture and team coverage is 15 European domestic leagues.</p><form action="/search" method="get" style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:16}}><input name="q" aria-label="Search football" type="search" defaultValue={q} maxLength={100} placeholder="Team, league or match" style={{flex:"1 1 180px",minWidth:0,padding:12,border:"1px solid #2a404b",borderRadius:8,background:"#101e28",color:"#f4f7fa"}}/><button type="submit" style={{padding:"10px 18px",background:"#00e676",color:"#071218",border:0,borderRadius:8,fontWeight:700}}>Search</button></form></header>{!words.length?<p>Enter a team name, league or match to get started.</p>:<>{(!teams||!fixtures||!picks||teams.partial||fixtures.partial)&&<p className={styles.note}>Some search sources are temporarily unavailable.</p>}{groups.map(g=><section className={styles.panel} key={g.name}><h2>{g.name} ({g.rows.length})</h2>{g.rows.length?<div className={styles.grid}>{g.rows.slice(0,24).map(row=><Link className={styles.card} key={row.path} href={row.path} prefetch={false}><strong>{row.art}{row.name}</strong><small>{row.detail}</small></Link>)}</div>:<p>No matching results.</p>}{g.rows.length>24&&<p>Showing the first 24 results. Refine your search to narrow the results.</p>}</section>)}</>}</main>
}
