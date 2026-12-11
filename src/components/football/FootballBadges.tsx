"use client";
import {useState} from "react";
import styles from "./FootballBadges.module.css";

// API-Football's country names are not always ISO names (e.g. Northern-Ireland).
const flags: Record<string,string> = {
 albania:"al",algeria:"dz",andorra:"ad",angola:"ao","antigua-and-barbuda":"ag",argentina:"ar",armenia:"am",aruba:"aw",australia:"au",austria:"at",azerbaijan:"az",bahrain:"bh",bangladesh:"bd",belarus:"by",belgium:"be",benin:"bj",bhutan:"bt",bolivia:"bo",bosnia:"ba",botswana:"bw",brazil:"br",bulgaria:"bg","burkina-faso":"bf",burundi:"bi",cambodia:"kh",cameroon:"cm",canada:"ca",chile:"cl",china:"cn","chinese-taipei":"tw",colombia:"co",congo:"cg","congo-dr":"cd","costa-rica":"cr",croatia:"hr",cyprus:"cy","czech-republic":"cz",czechia:"cz",denmark:"dk","dominican-republic":"do",ecuador:"ec",egypt:"eg","el-salvador":"sv",england:"gb-eng",estonia:"ee",eswatini:"sz",ethiopia:"et","faroe-islands":"fo",finland:"fi",france:"fr",gabon:"ga",georgia:"ge",germany:"de",ghana:"gh",gibraltar:"gi",greece:"gr",guatemala:"gt",honduras:"hn","hong-kong":"hk",hungary:"hu",iceland:"is",india:"in",indonesia:"id",iran:"ir",iraq:"iq",ireland:"ie",israel:"il",italy:"it","ivory-coast":"ci",jamaica:"jm",japan:"jp",jordan:"jo",kazakhstan:"kz",kenya:"ke",kosovo:"xk",kuwait:"kw",kyrgyzstan:"kg",laos:"la",latvia:"lv",lebanon:"lb",lesotho:"ls",liberia:"lr",libya:"ly",liechtenstein:"li",lithuania:"lt",luxembourg:"lu",macedonia:"mk","north-macedonia":"mk",malawi:"mw",malaysia:"my",mali:"ml",malta:"mt",mauritania:"mr",mexico:"mx",moldova:"md",mongolia:"mn",montenegro:"me",morocco:"ma",myanmar:"mm",netherlands:"nl","new-zealand":"nz",nicaragua:"ni",nigeria:"ng","northern-ireland":"gb-nir",norway:"no",oman:"om",panama:"pa",paraguay:"py",peru:"pe",philippines:"ph",poland:"pl",portugal:"pt",qatar:"qa",romania:"ro",russia:"ru",rwanda:"rw","san-marino":"sm","saudi-arabia":"sa",scotland:"gb-sct",senegal:"sn",serbia:"rs",singapore:"sg",slovakia:"sk",slovenia:"si","south-africa":"za","south-korea":"kr",spain:"es",sudan:"sd",suriname:"sr",sweden:"se",switzerland:"ch",syria:"sy",tajikistan:"tj",tanzania:"tz",thailand:"th","trinidad-and-tobago":"tt",tunisia:"tn",turkey:"tr","türkiye":"tr",turkmenistan:"tm",uganda:"ug",ukraine:"ua","united-arab-emirates":"ae",uruguay:"uy",usa:"us","united-states":"us",uzbekistan:"uz",venezuela:"ve",vietnam:"vn",wales:"gb-wls",zambia:"zm",zimbabwe:"zw"
};
const leagues: Record<string,{id:number;country:string}> = {
 "premier-league":{id:39,country:"England"},"championship":{id:40,country:"England"},"la-liga":{id:140,country:"Spain"},"segunda-division":{id:141,country:"Spain"},"serie-a":{id:135,country:"Italy"},"serie-b":{id:136,country:"Italy"},"bundesliga":{id:78,country:"Germany"},"2-bundesliga":{id:79,country:"Germany"},"ligue-1":{id:61,country:"France"},"ligue-2":{id:62,country:"France"},"eredivisie":{id:88,country:"Netherlands"},"primeira-liga":{id:94,country:"Portugal"},"belgian-pro-league":{id:144,country:"Belgium"},"swiss-super-league":{id:207,country:"Switzerland"},"super-lig":{id:203,country:"Turkey"}
};
const media="https://media.api-sports.io/";
const safeId=(id:number|null|undefined)=>typeof id==="number"&&Number.isSafeInteger(id)&&id>0;
function ImageBadge({src,size=24,flag=false}:{src?:string|null;size?:number;flag?:boolean}){
 const [failed,setFailed]=useState(false);
 if(!src||failed)return null;
 return <img className={flag?styles.flag:styles.badge} src={src} alt="" aria-hidden="true" width={size} height={flag?Math.round(size*.7):size} loading="lazy" decoding="async" onError={()=>setFailed(true)} />;
}
export function ClubBadge({id,logo,size=24}:{id?:number|null;logo?:string|null;size?:number}){
 const src=logo|| (safeId(id)?media+"football/teams/"+id+".png":null);
 return <ImageBadge key={src??"none"} src={src} size={size}/>;
}
export function CountryFlag({country,size=22}:{country?:string|null;size?:number}){
 const code=flags[(country??"").trim().toLowerCase().replace(/\s+/g,"-")];
 const src=code?media+"flags/"+code+".svg":null;
 return <ImageBadge key={src??"none"} src={src} size={size} flag/>;
}
export function CompetitionBadges({id,country,slug,size=26}:{id?:number|null;country?:string|null;slug?:string|null;size?:number}){
 const league=slug?leagues[slug]:undefined;
 const leagueId=id??league?.id;
 const src=safeId(leagueId)?media+"football/leagues/"+leagueId+".png":null;
 return <><CountryFlag country={country??league?.country} size={Math.max(18,size-4)}/><ImageBadge key={src??"none"} src={src} size={size}/></>;
}
export function MatchNames({home,away,homeId,awayId,homeLogo,awayLogo,size=24}:{home:string;away:string;homeId?:number|null;awayId?:number|null;homeLogo?:string|null;awayLogo?:string|null;size?:number}){
 return <><ClubBadge id={homeId} logo={homeLogo} size={size}/>{home} <span className={styles.vs}>vs</span> <ClubBadge id={awayId} logo={awayLogo} size={size}/>{away}</>;
}
