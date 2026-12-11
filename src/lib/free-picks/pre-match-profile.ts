import "server-only";
import {unstable_cache} from "next/cache";
import {getFixtureById,getLeagueSeasonFixtures,getRecentTeamFixtures,type ApiFootballFixture} from "@/lib/api-football/client";
import {summarize,type TeamMatch} from "@/lib/seo-stats/team-stats";
import type {PublicFreePick} from "./public-free-picks";

const fixtureInfo=unstable_cache(async(id:number)=>{
 const f=await getFixtureById(id);
 if(!f||f.fixture.id!==id||!f.teams?.home?.id||!f.teams?.away?.id)throw new Error("Fixture identity unavailable");
 return {id,home:f.teams.home.id,away:f.teams.away.id,league:f.league.id,competition:f.league.name,season:f.league.season};
},["free-pick-profile-fixture-v1"],{revalidate:43200});
const leagueHistory=unstable_cache(getLeagueSeasonFixtures,["free-pick-profile-league-v1"],{revalidate:21600});
const teamHistory=unstable_cache(async(id:number)=>getRecentTeamFixtures(id,24),["free-pick-profile-recent-v1"],{revalidate:21600});
const valid=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0;
function history(fixtures:ApiFootballFixture[],id:number,target:number,cutoff:number):TeamMatch[]{
 const seen=new Set<number>(),rows:TeamMatch[]=[];
 for(const f of fixtures){
  const k=f.fixture?.id,date=f.fixture?.date,h=f.teams?.home,a=f.teams?.away;
  if(!k||k===target||seen.has(k)||f.fixture.status?.short!=="FT"||!Number.isFinite(Date.parse(date))||Date.parse(date)>cutoff||!h||!a||(h.id!==id&&a.id!==id)||!valid(f.goals?.home)||!valid(f.goals?.away))continue;
  const home=h.id===id,opponent=home?a:h,ht=f.score?.halftime;
  seen.add(k);
  rows.push({id:k,date,opponent:opponent.name,opponentId:opponent.id,home,scored:home?f.goals.home:f.goals.away,conceded:home?f.goals.away:f.goals.home,firstHalfGoals:valid(ht?.home)&&valid(ht?.away)?ht.home+ht.away:null});
 }
 return rows.sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
}
const form=(ms:TeamMatch[])=>ms.slice(0,5).reverse().map(m=>m.scored>m.conceded?"W":m.scored===m.conceded?"D":"L");
const streak=(ms:TeamMatch[],key:"scored"|"conceded")=>{let n=0;for(const m of ms){if(m[key]<=0)break;n++}return n};
function side(ms:TeamMatch[],home:boolean){
 return {overall:summarize(ms),venue:summarize(ms.filter(m=>m.home===home)),form:form(ms),scoringStreak:streak(ms,"scored"),concedingStreak:streak(ms,"conceded")};
}
export type FreePickProfile={basis:string;home:ReturnType<typeof side>;away:ReturnType<typeof side>};
export async function getFreePickProfile(pick:Pick<PublicFreePick,"fixtureId"|"kickoffAt"|"publishedAt">):Promise<FreePickProfile|null>{
 const id=pick.fixtureId,kickoff=Date.parse(pick.kickoffAt??""),published=Date.parse(pick.publishedAt);
 if(!id||!Number.isSafeInteger(id)||!Number.isFinite(kickoff)||!Number.isFinite(published))return null;
 // Allow a conservative completion buffer: do not use fixtures beginning within
 // three hours of the earlier of publication and kickoff. Never use target result.
 const cutoff=Math.min(kickoff,published)-3*3600000;
 const f=await fixtureInfo(id);
 let h:TeamMatch[]=[],a:TeamMatch[]=[];
 if(typeof f.season==="number"){
  const rows=await leagueHistory(f.league,f.season).catch(()=>[]);
  const eligible=rows.filter(r=>r.league.id===f.league&&r.league.season===f.season);
  h=history(eligible,f.home,id,cutoff);a=history(eligible,f.away,id,cutoff);
 }
 let basis=f.competition+" · current-season competition matches";
 if(h.length<6||a.length<6){
  const [hh,aa]=await Promise.all([teamHistory(f.home).catch(()=>null),teamHistory(f.away).catch(()=>null)]);
  if(hh&&aa){
   const hr=history(hh,f.home,id,cutoff).slice(0,12),ar=history(aa,f.away,id,cutoff).slice(0,12);
   if(hr.length>=h.length&&ar.length>=a.length){h=hr;a=ar;basis="Last 12 available completed matches per team · all competitions";}
  }
 }
 if(!h.length&&!a.length)return null;
 return {basis,home:side(h,true),away:side(a,false)};
}
