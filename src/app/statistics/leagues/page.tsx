import Link from "next/link";
import {pageMetadata} from "@/lib/seo/metadata";
import {teamLeagues} from "@/lib/seo-stats/team-stats";
import {getMatchDirectory,isCompleted} from "@/lib/seo-stats/match-analysis";
import {marketLinks} from "@/lib/seo-stats/navigation";
import cards from "@/components/seo/SeasonCards.module.css";
import styles from "../centre.module.css";
export const dynamic="force-dynamic";
export const metadata=pageMetadata("Football Season Hub | League Statistics & Standings","Explore 15 European football leagues across 10 countries, with standings, goals, BTTS, match analysis and team statistics.","/statistics/leagues");
const flags:Record<string,string>={England:"gb-eng",Spain:"es",Germany:"de",Italy:"it",France:"fr",Netherlands:"nl",Portugal:"pt",Belgium:"be",Switzerland:"ch",Turkey:"tr"};
const flagUrl=(country:string)=>"https://media.api-sports.io/flags/"+flags[country]+".svg";
const logoUrl=(id:number)=>"https://media.api-sports.io/football/leagues/"+id+".png";
function CompetitionLogo({id}:{id:number}){return <img src={logoUrl(id)} alt="" width={28} height={28} loading="lazy" decoding="async" style={{width:28,height:28,objectFit:"contain",background:"#f3f5f7",padding:3,borderRadius:6,flexShrink:0}}/>;}
export default async function LeaguesPage(){
 const directory=await getMatchDirectory().catch(()=>null);
 const countries=[...new Set(teamLeagues.map(l=>l.country))];
 const totals=(directory?.groups??[]).map(g=>{const ms=g.matches.filter(isCompleted),n=ms.length,half=ms.filter(m=>typeof m.firstHalfGoals==="number");return {league:g.league,n,goals:n?ms.reduce((s,m)=>s+m.homeScore!+m.awayScore!,0)/n:0,btts:n?ms.filter(m=>m.homeScore!>0&&m.awayScore!>0).length/n:0,half:half.length?half.filter(m=>(m.firstHalfGoals??0)>0).length/half.length:0,halfN:half.length}}).filter(g=>g.n>0);
 const max=(key:"goals"|"btts"|"half",asc=false)=>totals.filter(g=>key!=="half"||g.halfN>0).slice().sort((a,b)=>asc?a[key]-b[key]:b[key]-a[key])[0];
 const highlights=[{label:"Most goals per match",row:max("goals"),key:"goals"},{label:"Highest BTTS rate",row:max("btts"),key:"btts"},{label:"First-half goals",row:max("half"),key:"half"},{label:"Fewest goals per match",row:max("goals",true),key:"goals"}] as const;
 return <main className={styles.page}><nav className={styles.crumbs}><Link href="/statistics">Football statistics</Link> / Season Hub</nav><header className={styles.hero}><span className={styles.eyebrow}>{countries.length} COUNTRIES · {teamLeagues.length} LEAGUES</span><h1>Football Season Hub</h1><p>Choose a country and explore standings, goal trends, club statistics, fixtures and player leaders. Compare completed domestic league matches.</p></header>
 {totals.length>0&&<section><h2 className={styles.heading}>Season highlights</h2><div className={styles.metrics}>{highlights.map(h=>h.row&&<Link className={styles.card} key={h.label} href={"/statistics/leagues/"+h.row.league.slug}><small>{h.label}</small><strong style={{display:"flex",alignItems:"center",gap:8}}><CompetitionLogo id={h.row.league.id}/>{h.row.league.name}</strong><span className={styles.arrow}>{h.key==="goals"?h.row.goals.toFixed(2)+" / match":(h.row[h.key]*100).toFixed(1)+"%"}</span><small>{h.key==="half"?h.row.halfN:h.row.n} sampled matches</small></Link>)}</div></section>}
 <section><h2 className={styles.heading}>Choose a country</h2><div className={cards.countryGrid}>{countries.map(country=>{const leagues=teamLeagues.filter(l=>l.country===country);const rows=totals.filter(t=>t.league.country===country);return <article key={country}><h2 style={{display:"flex",alignItems:"center",gap:12,minHeight:36}}><img src={flagUrl(country)} alt="" width={44} height={30} loading="lazy" decoding="async" style={{width:44,height:30,objectFit:"contain",flexShrink:0,borderRadius:3}}/>{country}</h2>{leagues.map(l=><Link key={l.id} href={"/statistics/leagues/"+l.slug} prefetch={false} style={{display:"flex",alignItems:"center",gap:10,minHeight:36}}><CompetitionLogo id={l.id}/><span style={{flex:1,minWidth:0}}>{l.name}</span><span aria-hidden="true">→</span></Link>)}<p className={cards.muted}>{leagues.length} {leagues.length===1?"league":"leagues"} · {rows.length?rows.reduce((n,r)=>n+r.n,0)+" completed matches":"Match totals unavailable"}</p></article>})}</div></section>
 {(!directory||directory.partial)&&<p className={styles.note}>Some league data is temporarily unavailable; coverage and highlights use available fixtures only.</p>}
 <nav className={styles.nav}>{marketLinks.map(m=><Link key={m.slug} href={"/statistics/leagues/"+m.slug}>{m.name} league rankings</Link>)}<Link href="/statistics/teams">Football team statistics</Link><Link href="/statistics/compare">Compare teams</Link><Link href="/analysis">Match centre</Link></nav></main>
}
