import "server-only";
import {isCompleted,preMatchHistory,matchPath,teamLink,kickoffFormat,type PublicMatch} from "./match-analysis";
import {summarize,type TeamLeague,type TeamMatch} from "./team-stats";
import type {ApiFootballStanding} from "@/lib/api-football/client";
import type {ClubCard,MatchCard} from "@/components/seo/SeasonCards";
const form=(ms:TeamMatch[])=>ms.slice(0,5).reverse().map(m=>m.scored>m.conceded?"W":m.scored===m.conceded?"D":"L");
const streak=(ms:TeamMatch[],key:"scored"|"conceded")=>{let n=0;for(const m of ms){if(m[key]<=0)break;n++}return n};
type Schedule={league:TeamLeague;season:number;matches:PublicMatch[]};
export function buildClubCards(data:Schedule,standings:ApiFootballStanding[]|null):ClubCard[]{
 const all=data.matches,complete=all.filter(isCompleted);
 const teams=[...new Map(all.flatMap(m=>[m.home,m.away]).map(t=>[t.id,t])).values()];
 return teams.map(t=>{const ms:TeamMatch[]=complete.filter(m=>m.home.id===t.id||m.away.id===t.id).slice().reverse().map(m=>{const home=m.home.id===t.id;return {id:m.id,date:m.date,opponent:(home?m.away:m.home).name,opponentId:(home?m.away:m.home).id,home,scored:(home?m.homeScore:m.awayScore)!,conceded:(home?m.awayScore:m.homeScore)!,firstHalfGoals:m.firstHalfGoals}});const s=summarize(ms),r=standings?.find(r=>r.team.id===t.id),f=form(ms);return {id:t.id,name:t.name,logo:t.logo,path:teamLink(data.league,t),rank:r?.rank??null,points:r?.points??null,sample:s,form:f,formPoints:f.reduce((n,x)=>n+(x==="W"?3:x==="D"?1:0),0),scoringStreak:streak(ms,"scored"),concedingStreak:streak(ms,"conceded")}})
}
export function buildMatchCards(data:Schedule,matches:PublicMatch[],standings:ApiFootballStanding[]|null=null):MatchCard[]{
 return matches.map(m=>{const home=preMatchHistory(data.matches,m,m.home.id),away=preMatchHistory(data.matches,m,m.away.id);
 const side=(club:PublicMatch["home"],ms:TeamMatch[],venue:boolean)=>({name:club.name,logo:club.logo,rank:standings?.find(r=>r.team.id===club.id)?.rank??null,sample:summarize(ms),venue:summarize(ms.filter(x=>x.home===venue)),form:form(ms),scoringStreak:streak(ms,"scored"),concedingStreak:streak(ms,"conceded")});
 const h2h=home.filter(x=>x.opponentId===m.away.id);
 return {id:m.id,date:m.date,displayDate:kickoffFormat.format(new Date(m.date)),status:m.status,round:m.round,venue:m.venue,path:matchPath(data.league,data.season,m),home:side(m.home,home,true),away:side(m.away,away,false),homeScore:m.homeScore,awayScore:m.awayScore,h2h:{n:h2h.length,goals:h2h.reduce((n,x)=>n+x.scored+x.conceded,0)}}})
}
