import "server-only";
import { unstable_cache } from "next/cache";
import { getFixtureDetailsByIds } from "@/lib/api-football/client";
import { getMatchLeague, isCompleted, preMatchHistory, summarize, getUpcomingRound, matchPath, type PublicMatch } from "@/lib/seo-stats/match-analysis";
import { teamLeagues, type TeamLeague } from "@/lib/seo-stats/team-stats";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { summarizePerformance, PAID_STATISTICS_MARKETS, type PerformanceRow } from "@/lib/statistics/helpers";

export type SeasonData = Awaited<ReturnType<typeof getMatchLeague>>;
export const avg = (n:number,d:number) => d ? n/d : null;
export const rate = (n:number,d:number) => d ? 100*n/d : null;
export const numberText = (n:number|null,digits=2) => n===null||!Number.isFinite(n) ? "—" : n.toFixed(digits);
export function upcomingRows(groups:SeasonData[],now=Date.now()) {
 return groups.flatMap(g=>getUpcomingRound(g.matches,now).matches.filter(m=>m.status==="NS"&&Date.parse(m.date)>=now).map(m=>{
  const h=preMatchHistory(g.matches,m,m.home.id),a=preMatchHistory(g.matches,m,m.away.id);
  const hs=summarize(h),as=summarize(a),hv=summarize(h.filter(x=>x.home)),av=summarize(a.filter(x=>!x.home));
  const mean=(x:number|null,y:number|null)=>x===null||y===null?null:(x+y)/2;
  return {id:m.id,home:m.home.name,away:m.away.name,homeId:m.home.id,awayId:m.away.id,homeLogo:m.home.logo,awayLogo:m.away.logo,leagueId:g.league.id,country:g.league.country,league:g.league.name,slug:g.league.slug,date:m.date,path:matchPath(g.league,g.season,m),sample:Math.min(hs.n,as.n),homeSample:hs.n,awaySample:as.n,goals:mean(avg(hs.gf+hs.ga,hs.n),avg(as.gf+as.ga,as.n)),over:mean(rate(hs.over,hs.n),rate(as.over,as.n)),btts:mean(rate(hs.btts,hs.n),rate(as.btts,as.n)),homePPG:avg(hv.wins*3+hv.draws,hv.n),awayPPG:avg(av.wins*3+av.draws,av.n),homeVenueSample:hv.n,awayVenueSample:av.n};
 }));
}
export function leagueSummary(g:SeasonData,teamId:number|null=null) {
 const ms=g.matches.filter(m=>isCompleted(m)&&(!teamId||m.home.id===teamId||m.away.id===teamId));
 const n=ms.length,goals=ms.reduce((a,m)=>a+m.homeScore!+m.awayScore!,0),over=ms.filter(m=>m.homeScore!+m.awayScore!>=3).length,btts=ms.filter(m=>m.homeScore!>0&&m.awayScore!>0).length;
 return {season:g.season,n,goals:avg(goals,n),over:rate(over,n),btts:rate(btts,n)};
}
export function meetings(groups:SeasonData[],first:number,second:number){
 return groups.flatMap(g=>g.matches.filter(m=>isCompleted(m)&&((m.home.id===first&&m.away.id===second)||(m.home.id===second&&m.away.id===first))).map(m=>({match:m,path:matchPath(g.league,g.season,m)}))).sort((a,b)=>Date.parse(b.match.date)-Date.parse(a.match.date));
}
const detailBatch=unstable_cache(async(ids:number[])=>getFixtureDetailsByIds(ids),["premium-fixture-details-v1"],{revalidate:86400});
const eventMetrics=["Corner Kicks","Yellow Cards","Red Cards","expected_goals"] as const;
function numeric(v:unknown,decimal:boolean):number|null{
 if(typeof v!=="number"&&(typeof v!=="string"||!/^\d+(\.\d+)?$/.test(v.trim())))return null;
 const n=Number(v);return Number.isFinite(n)&&n>=0&&(decimal||Number.isInteger(n))?n:null;
}
export async function eventReport(g:SeasonData,teamId:number|null){
 const selected=g.matches.filter(m=>isCompleted(m)&&(!teamId||m.home.id===teamId||m.away.id===teamId)).slice().sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).slice(0,60);
 const ids=selected.map(m=>m.id);const wanted=new Set(ids);
 const batches=[];for(let i=0;i<ids.length;i+=20)batches.push(ids.slice(i,i+20).sort((a,b)=>a-b));
 const results=await Promise.allSettled(batches.map(detailBatch));
 const rows=results.flatMap(r=>r.status==="fulfilled"?r.value:[]);
 const seen=new Set<number>();
 const totals=eventMetrics.map(key=>({key,for:0,against:0,n:0,home:0,away:0}));
 for(const row of rows){
  if(!wanted.has(row.fixture.id)||seen.has(row.fixture.id)||row.league.id!==g.league.id||row.league.season!==g.season||row.fixture.status?.short!=="FT")continue;
  seen.add(row.fixture.id);
  for(const item of totals){
   const value=(id:number)=>numeric(row.statistics?.find(s=>s.team?.id===id)?.statistics?.find(s=>s.type?.toLowerCase().replace(/\s+/g,"_")===item.key.toLowerCase().replace(/\s+/g,"_"))?.value,item.key==="expected_goals");
   const h=value(row.teams.home.id),a=value(row.teams.away.id);
   // Missing data is not zero, especially red cards and xG.
   if(h===null||a===null)continue;
   item.n++;item.home+=h;item.away+=a;
   if(teamId){item.for+=row.teams.home.id===teamId?h:a;item.against+=row.teams.home.id===teamId?a:h;}
  }
 }
 return {requested:ids.length,received:seen.size,partial:results.some(r=>r.status==="rejected"),rows:totals.map(t=>({label:t.key==="expected_goals"?"Provider-reported xG":t.key,sample:t.n,total:avg(t.home+t.away,t.n),first:avg(teamId?t.for:t.home,t.n),second:avg(teamId?t.against:t.away,t.n)}))};
}
type ModelRow=PerformanceRow&{id:string;market:string;confidence:number|null;competition:string;country:string};
export async function modelRows(){
 const client=createAdminSupabaseClient() as any;
 const rows:any[]=[];
 for(let i=0;;i+=500){
  const {data,error}=await client.from("recommendations").select("id,fixture_id,market,odds,confidence,published_at,result_status,unit_profit").eq("access_tier","paid").in("market",PAID_STATISTICS_MARKETS).not("published_at","is",null).order("published_at",{ascending:true}).order("id",{ascending:true}).range(i,i+499);
  if(error)throw new Error("Historical recommendations unavailable");
  rows.push(...(data??[]));if(!data||data.length<500)break;
 }
 const ids=[...new Set(rows.map(r=>String(r.fixture_id)))];
 const fixtures=new Map<string,{competition_name:string;competition_country:string|null}>();
 for(let i=0;i<ids.length;i+=150){
  const {data,error}=await client.from("fixtures").select("id,competition_name,competition_country").in("id",ids.slice(i,i+150));
  if(error)throw new Error("Competition mapping unavailable");
  for(const f of data??[])fixtures.set(String(f.id),f);
 }
 return rows.map((r):ModelRow=>({id:r.id,market:r.market,odds:r.odds===null?null:Number(r.odds),confidence:r.confidence===null?null:Number(r.confidence)*100,published_at:r.published_at,result_status:r.result_status,unit_profit:r.unit_profit===null?null:Number(r.unit_profit),competition:fixtures.get(String(r.fixture_id))?.competition_name??"Unknown",country:fixtures.get(String(r.fixture_id))?.competition_country??""}));
}
export const marketName=(m:string)=>({ou25:"Over/Under 2.5",btts:"BTTS",double_chance:"Double Chance"} as Record<string,string>)[m]??m;
export const oddsBucket=(n:number|null)=>n===null||!Number.isFinite(n)||n<=1?"Unknown":n<1.5?"1.01–1.49":n<1.8?"1.50–1.79":n<2.1?"1.80–2.09":"2.10+";
export const confidenceBucket=(n:number|null)=>n===null||!Number.isFinite(n)?"Unknown":n<60?"Below 60%":n<70?"60–69%":n<80?"70–79%":"80%+";
export function breakdown(rows:ModelRow[],group:(r:ModelRow)=>string){
 const groups=new Map<string,ModelRow[]>();
 for(const row of rows){const key=group(row);const bucket=groups.get(key)??[];bucket.push(row);groups.set(key,bucket);}
 return [...groups].map(([label,rs])=>{
  const summary=summarizePerformance(rs);
  const priced=rs.filter(r=>(r.result_status==="won"||r.result_status==="lost")&&r.odds!==null&&Number.isFinite(r.odds)&&r.odds>1&&r.unit_profit!==null&&Number.isFinite(r.unit_profit)).length;
  return {label,total:summary.totalPicks,settled:summary.settledPicks,void:summary.void,pending:summary.pendingPicks,priced,avgOdds:summary.averageOdds,units:summary.unitsProfit,roi:priced?summary.roiPct:null};
 }).sort((a,b)=>b.total-a.total||a.label.localeCompare(b.label));
}

type XgMatch={id:number;date:string;homeId:number;awayId:number;home:string;away:string;homeXg:number;awayXg:number;homeGoals:number;awayGoals:number};
type XgTeamMatch={id:number;date:string;opponent:string;opponentId:number;home:boolean;xg:number;xga:number;gf:number;ga:number};
export function summarizeXg(rows:XgTeamMatch[]){
 const n=rows.length;
 const sum=(key:"xg"|"xga"|"gf"|"ga")=>rows.reduce((s,r)=>s+r[key],0);
 const xg=sum("xg"),xga=sum("xga"),gf=sum("gf"),ga=sum("ga");
 return {n,xg:avg(xg,n),xga:avg(xga,n),xgd:avg(xg-xga,n),gf:avg(gf,n),ga:avg(ga,n),finishing:avg(gf-xg,n),conceding:avg(ga-xga,n),totalXg:xg,totalXga:xga};
}
export function xgTeamRows(matches:XgMatch[],id:number):XgTeamMatch[]{
 return matches.filter(m=>m.homeId===id||m.awayId===id).map(m=>{
  const home=m.homeId===id;
  return {id:m.id,date:m.date,opponent:home?m.away:m.home,opponentId:home?m.awayId:m.homeId,home,xg:home?m.homeXg:m.awayXg,xga:home?m.awayXg:m.homeXg,gf:home?m.homeGoals:m.awayGoals,ga:home?m.awayGoals:m.homeGoals};
 }).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
}
export async function xgReport(g:SeasonData){
 const completed=g.matches.filter(isCompleted).sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)||a.id-b.id);
 const map=new Map(completed.map(m=>[m.id,m]));
 const ids=completed.map(m=>m.id);
 const batches:number[][]=[];
 for(let i=0;i<ids.length;i+=20)batches.push(ids.slice(i,i+20).sort((a,b)=>a-b));
 const matches:XgMatch[]=[];const seen=new Set<number>();let failed=0;
 // Reuse cached provider batches and keep concurrent request volume bounded.
 for(let i=0;i<batches.length;i+=3){
  const results=await Promise.allSettled(batches.slice(i,i+3).map(detailBatch));
  for(const result of results){
   if(result.status==="rejected"){failed++;continue;}
   for(const row of result.value){
    const m=map.get(row.fixture.id);
    if(!m||seen.has(m.id)||row.league.id!==g.league.id||row.league.season!==g.season||row.fixture.status?.short!=="FT"||row.teams.home.id!==m.home.id||row.teams.away.id!==m.away.id)continue;
    seen.add(m.id);
    const xg=(id:number)=>numeric(row.statistics?.find(s=>s.team?.id===id)?.statistics?.find(s=>["expected_goals","xg"].includes(s.type?.trim().toLowerCase().replace(/\s+/g,"_")??""))?.value,true);
    const h=xg(m.home.id),a=xg(m.away.id);
    if(h===null||a===null)continue;
    matches.push({id:m.id,date:m.date,homeId:m.home.id,awayId:m.away.id,home:m.home.name,away:m.away.name,homeXg:h,awayXg:a,homeGoals:m.homeScore!,awayGoals:m.awayScore!});
   }
  }
 }
 const teams=[...new Map(completed.flatMap(m=>[m.home,m.away]).map(t=>[t.id,t])).values()].map(t=>{
  const rows=xgTeamRows(matches,t.id),played=completed.filter(m=>m.home.id===t.id||m.away.id===t.id).length;
  return {id:t.id,name:t.name,played,overall:summarizeXg(rows),home:summarizeXg(rows.filter(r=>r.home)),away:summarizeXg(rows.filter(r=>!r.home)),recent:summarizeXg(rows.slice(0,5)),rows};
 }).sort((a,b)=>(b.overall.xgd??-Infinity)-(a.overall.xgd??-Infinity)||a.name.localeCompare(b.name));
 return {requested:ids.length,received:seen.size,covered:matches.length,failed,teams,matches};
}
