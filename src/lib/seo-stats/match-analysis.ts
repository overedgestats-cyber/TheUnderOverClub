import "server-only";
import {premiumCompetitions,isPublicCompetition,defaultCompetitionSeason,type Competition} from "@/lib/premium/competitions";
import { unstable_cache } from "next/cache";
import { getLeagueSeasonFixtures } from "@/lib/api-football/client";
import { getCompletedLeagueFixtures, getCurrentEuropeanSeasonStartYear } from "./over25-leagues";
import { teamLeagues, summarize, type TeamLeague, type TeamMatch } from "./team-stats";

export { teamLeagues, summarize, getCurrentEuropeanSeasonStartYear };
type Club = { id: number; name: string; logo?: string | null };
export type PublicMatch = { id: number; date: string; status: string; home: Club; away: Club; homeScore: number | null; awayScore: number | null; firstHalfGoals?: number | null; round?: string | null; venue?: string | null };
const excluded = new Set(["TBD","PST","CANC","ABD","AWD","WO"]);
function slugify(name: string) {
  return name.normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,70) || "team";
}
export function matchPath(league: Competition, season: number, match: PublicMatch) {
  if(!isPublicCompetition(league))return "/premium?view=fixture&league="+league.slug+"&season="+season+"&fixture="+match.id;
  return "/analysis/"+league.slug+"/"+season+"/"+slugify(match.home.name)+"-vs-"+slugify(match.away.name)+"-"+match.id;
}
export function teamLink(league: TeamLeague, club: Club) {
  return "/statistics/teams/"+league.slug+"/"+club.name.normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")+"-"+club.id;
}
const loadSchedule = unstable_cache(async (id: number, season: number) => {
  const league=premiumCompetitions.find(l=>l.id===id);
  if(!league) throw new Error("Unsupported league");
  const source=await getLeagueSeasonFixtures(id,season);
  const matches=new Map<number,PublicMatch>();
  for(const item of source) {
    const f=item.fixture, h=item.teams?.home, a=item.teams?.away;
    if(item.league?.id!==id || (item.league?.season!==undefined&&item.league.season!==season) || !Number.isSafeInteger(f?.id) || !Number.isFinite(Date.parse(f?.date??"")) || !Number.isSafeInteger(h?.id)||!Number.isSafeInteger(a?.id)||!h?.name||!a?.name||!f.status?.short) continue;
    const valid=(n:number|null|undefined)=>typeof n==="number"&&Number.isInteger(n)&&n>=0?n:null;
    matches.set(f.id,{id:f.id,date:f.date,status:f.status.short,home:{id:h.id,name:h.name,logo:h.logo},away:{id:a.id,name:a.name,logo:a.logo},homeScore:valid(item.goals?.home),awayScore:valid(item.goals?.away),firstHalfGoals:valid(item.score?.halftime?.home)!==null&&valid(item.score?.halftime?.away)!==null?valid(item.score?.halftime?.home)!+valid(item.score?.halftime?.away)!:null,round:item.league.round,venue:f.venue?.name});
  }
  if(!matches.size)throw new Error("League schedule temporarily unavailable");
  return { league, season, updatedAt:new Date().toISOString(),matches:[...matches.values()].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)||a.id-b.id) };
},["public-football-season-schedule-v2"],{revalidate:10800});

export function getMatchLeague<T extends Competition>(league:T, season=defaultCompetitionSeason(league)) {
  return loadSchedule(league.id,season).then(data=>({...data,league}));
}

export async function getMatchDirectory() {
  const settled=await Promise.allSettled(teamLeagues.map(l=>getMatchLeague(l)));
  const groups=settled.flatMap(r=>r.status==="fulfilled"?[r.value]:[]);
  if(!groups.length)throw new Error("Match schedules temporarily unavailable");
  return {groups,partial:groups.length!==teamLeagues.length};
}
export async function getPremiumMatchDirectory(selected?:string){
 const requested=premiumCompetitions.filter(l=>!selected||l.slug===selected);
 if(!requested.length)return {groups:[],partial:false};
 const groups:Awaited<ReturnType<typeof getMatchLeague<Competition>>>[]=[];
 for(let i=0;i<requested.length;i+=5){
  const batch=await Promise.allSettled(requested.slice(i,i+5).map(l=>getMatchLeague(l)));
  groups.push(...batch.flatMap(r=>r.status==="fulfilled"?[r.value]:[]));
 }
 return {groups,partial:groups.length!==requested.length};
}
export function isCompleted(m:PublicMatch) {
  return m.status==="FT" && m.homeScore!==null && m.awayScore!==null;
}
export function preMatchHistory(matches:PublicMatch[], match:PublicMatch, teamId:number):TeamMatch[] {
  return matches.filter(m=>m.id!==match.id&&isCompleted(m)&&Date.parse(m.date)<Date.parse(match.date)&&(m.home.id===teamId||m.away.id===teamId))
    .sort((a,b)=>Date.parse(b.date)-Date.parse(a.date))
    .map(m=>{const home=m.home.id===teamId;const other=home?m.away:m.home;return {id:m.id,date:m.date,opponent:other.name,opponentId:other.id,home,scored:(home?m.homeScore:m.awayScore)!,conceded:(home?m.awayScore:m.homeScore)!,firstHalfGoals:m.firstHalfGoals}});
}
export function canIndexMatch(matches:PublicMatch[], match:PublicMatch, now=Date.now()) {
  return !excluded.has(match.status) && Date.parse(match.date)<=now+14*86400000 &&
    preMatchHistory(matches,match,match.home.id).length>=3 &&
    preMatchHistory(matches,match,match.away.id).length>=3;
}
export async function previousMeetings(league:TeamLeague,season:number,matches:PublicMatch[],match:PublicMatch) {
  const samePair=(m:PublicMatch)=>(m.home.id===match.home.id&&m.away.id===match.away.id)||(m.home.id===match.away.id&&m.away.id===match.home.id);
  const previous=await getCompletedLeagueFixtures(league.id,season-1).catch(()=>null);
  const prior:PublicMatch[]=[];
  for(const m of previous??[]) {
    const h=m.teams?.home,a=m.teams?.away,f=m.fixture,hs=m.goals?.home,as=m.goals?.away;
    if(typeof f?.id!=="number"||!f.date||!Number.isFinite(Date.parse(f.date))||f.status?.short!=="FT"||typeof h?.id!=="number"||typeof a?.id!=="number"||!h.name||!a.name||typeof hs!=="number"||typeof as!=="number")continue;
    prior.push({id:f.id,date:f.date,status:"FT",home:{id:h.id,name:h.name},away:{id:a.id,name:a.name},homeScore:hs,awayScore:as});
  }
  return { previousSeasonAvailable:previous!==null, meetings:[...matches,...prior].filter(m=>m.id!==match.id&&isCompleted(m)&&samePair(m)&&Date.parse(m.date)<Date.parse(match.date)).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).slice(0,6) };
}
export function statusLabel(status:string) {
  return ({NS:"Scheduled",TBD:"Kickoff to be confirmed",FT:"Full-time",HT:"Half-time","1H":"First half","2H":"Second half",LIVE:"In progress",PST:"Postponed",CANC:"Cancelled",ABD:"Abandoned",SUSP:"Suspended",INT:"Interrupted",AWD:"Awarded",WO:"Walkover"} as Record<string,string>)[status]??status;
}
export const kickoffFormat=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Berlin",day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit",hourCycle:"h23",timeZoneName:"short"});

// Select the current/next scheduled round, not every future season fixture.
// Round identifiers include the competition phase (e.g. Regular Season - 15).
export function getUpcomingRound(matches: PublicMatch[], now=Date.now()) {
  const live = new Set(["1H","HT","2H","ET","BT","P","LIVE"]);
  const scheduled = (m:PublicMatch) => m.status==="NS" && Date.parse(m.date)>=now-8*3600000;
  const inPlay = (m:PublicMatch) => live.has(m.status) && Date.parse(m.date)>=now-8*3600000;
  const candidates = matches.filter(m=>scheduled(m)||inPlay(m)).sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)||a.id-b.id);
  const anchor = candidates[0];
  if (!anchor) return {round:null, matches:[] as PublicMatch[]};
  const round = anchor.round?.trim() || null;
  const start = Date.parse(anchor.date);
  // Missing round metadata: use a bounded three-day window rather than all fixtures.
  const selected = matches.filter(m=>round ? m.round?.trim()===round && !["CANC","ABD","PST","TBD","SUSP","INT"].includes(m.status) : (scheduled(m)||inPlay(m)) && Date.parse(m.date)<=start+72*3600000);
  return {round, matches:selected.sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)||a.id-b.id)};
}
