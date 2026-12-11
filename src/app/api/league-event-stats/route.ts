import {NextRequest,NextResponse} from "next/server";
import {unstable_cache} from "next/cache";
import {getFixtureDetailsByIds} from "@/lib/api-football/client";
import {teamLeagues} from "@/lib/seo-stats/team-stats";
import {getMatchLeague,isCompleted} from "@/lib/seo-stats/match-analysis";
export const dynamic="force-dynamic";
const labels=["Corner Kicks","Yellow Cards","Red Cards"] as const;
type Metric=typeof labels[number];
function numeric(v:unknown){if(typeof v!=="number"&&typeof v!=="string")return null;if(typeof v==="string"&&!/^\d+$/.test(v.trim()))return null;const n=Number(v);return Number.isSafeInteger(n)&&n>=0?n:null}
const sample=unstable_cache(async(leagueId:number,season:number,ids:number[])=>{
 const rows=await getFixtureDetailsByIds(ids);
 const totals:Record<Metric,{sum:number;n:number}>={"Corner Kicks":{sum:0,n:0},"Yellow Cards":{sum:0,n:0},"Red Cards":{sum:0,n:0}};
 let totalCards=0,cardN=0;const seen=new Set<number>();
 for(const row of rows){if(row.league?.id!==leagueId||row.league?.season!==season||row.fixture?.status?.short!=="FT"||!ids.includes(row.fixture.id)||seen.has(row.fixture.id))continue;seen.add(row.fixture.id);
 const teams=[row.teams?.home?.id,row.teams?.away?.id];if(teams.some(id=>!id))continue;
 const counts:Partial<Record<Metric,number>>={};
 for(const label of labels){const vals=teams.map(id=>numeric(row.statistics?.find(s=>s.team?.id===id)?.statistics?.find(s=>s.type===label)?.value));if(vals.every(v=>v!==null)){const sum=vals.reduce<number>((a,v)=>a+(v??0),0);totals[label].sum+=sum;totals[label].n++;counts[label]=sum}}
 if(counts["Yellow Cards"]!==undefined&&counts["Red Cards"]!==undefined){cardN++;totalCards+=counts["Yellow Cards"]+counts["Red Cards"]}
 }
 const metrics=[...labels.map(label=>({label,average:totals[label].n?totals[label].sum/totals[label].n:null,sample:totals[label].n})),{label:"Total reported cards",average:cardN?totalCards/cardN:null,sample:cardN}];
 return {requested:ids.length,received:seen.size,metrics,updatedAt:new Date().toISOString()};
},["league-recent-event-stats-v1"],{revalidate:43200});
export async function GET(req:NextRequest){
 const slug=req.nextUrl.searchParams.get("league"),league=teamLeagues.find(l=>l.slug===slug);
 if(!league)return NextResponse.json({error:"Unknown league"},{status:400});
 try{const data=await getMatchLeague(league);const ids=data.matches.filter(isCompleted).slice().sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).slice(0,20).map(m=>m.id);if(!ids.length)return NextResponse.json({requested:0,received:0,metrics:[],updatedAt:null});const result=await sample(league.id,data.season,ids);return NextResponse.json(result,{headers:{"Cache-Control":"public, s-maxage=3600, stale-while-revalidate=3600"}})}catch{return NextResponse.json({error:"Detailed fixture statistics are temporarily unavailable"},{status:503,headers:{"Cache-Control":"no-store"}})}
}
