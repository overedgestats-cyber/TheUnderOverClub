import "server-only";
import {teamLeagues} from "@/lib/seo-stats/team-stats";
import {getCurrentEuropeanSeasonStartYear} from "@/lib/seo-stats/over25-leagues";
import {getCompetitionSeasons} from "@/lib/api-football/client";
import {unstable_cache} from "next/cache";

export type Competition={id:number;slug:string;name:string;country:string};
type Extra=Competition&{cycle:number;anchor?:number;calendar?:boolean};
const extras:Extra[]=[
 {id:2,slug:"champions-league",name:"UEFA Champions League",country:"World",cycle:1},
 {id:3,slug:"europa-league",name:"UEFA Europa League",country:"World",cycle:1},
 {id:848,slug:"conference-league",name:"UEFA Conference League",country:"World",cycle:1},
 {id:531,slug:"uefa-super-cup",name:"UEFA Super Cup",country:"World",cycle:1,calendar:true},
 {id:5,slug:"nations-league",name:"UEFA Nations League",country:"World",cycle:2,anchor:2026},
 {id:13,slug:"copa-libertadores",name:"Copa Libertadores",country:"World",cycle:1,calendar:true},
 {id:17,slug:"afc-champions-league",name:"AFC Champions League Elite",country:"World",cycle:1},
 {id:1,slug:"world-cup",name:"FIFA World Cup",country:"World",cycle:4,anchor:2026,calendar:true},
 {id:4,slug:"euro",name:"UEFA EURO",country:"World",cycle:4,anchor:2024,calendar:true},
 {id:6,slug:"africa-cup-of-nations",name:"Africa Cup of Nations",country:"World",cycle:2,anchor:2025,calendar:true},
 {id:9,slug:"copa-america",name:"Copa América",country:"World",cycle:4,anchor:2024,calendar:true},
 {id:22,slug:"concacaf-gold-cup",name:"CONCACAF Gold Cup",country:"World",cycle:2,anchor:2025,calendar:true},
 {id:536,slug:"concacaf-nations-league",name:"CONCACAF Nations League",country:"World",cycle:2,anchor:2025,calendar:true}
];
export const premiumCompetitions:Competition[]=[...teamLeagues,...extras];
export const isPublicCompetition=(league:Competition)=>teamLeagues.some(l=>l.id===league.id);
export function defaultCompetitionSeason(league:Competition,now=new Date()){
 const extra=extras.find(l=>l.id===league.id),year=extra?.calendar?now.getUTCFullYear():getCurrentEuropeanSeasonStartYear(now);
 if(!extra?.anchor)return year;
 return year-((year-extra.anchor)%extra.cycle+extra.cycle)%extra.cycle;
}
const editions=unstable_cache(async(id:number)=>getCompetitionSeasons(id),["premium-competition-editions-v1"],{revalidate:86400});
export async function competitionSeasons(league:Competition){
 const extra=extras.find(l=>l.id===league.id),current=defaultCompetitionSeason(league);
 if(!extra)return [current,current-1,current-2];
 const reported=await editions(league.id).catch(()=>[]);
 // Edition years are taken from the provider, not assumed consecutive for tournaments.
 const years=reported.filter(y=>y<=current).sort((a,b)=>b-a).slice(0,3);
 return years.length?years:[current,current-extra.cycle,current-2*extra.cycle];
}
export function competitionSeasonLabel(league:Competition,year:number){
 return extras.find(l=>l.id===league.id)?.calendar?String(year):year+"/"+String(year+1).slice(-2);
}
