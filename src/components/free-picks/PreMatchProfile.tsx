import {getFreePickProfile,type FreePickProfile} from "@/lib/free-picks/pre-match-profile";
import type {PublicFreePick} from "@/lib/free-picks/public-free-picks";
import styles from "./PreMatchProfile.module.css";

const avg=(n:number,d:number)=>d?n/d:null;
const pct=(n:number,d:number)=>d?100*n/d:null;
type Side=FreePickProfile["home"];
function values(t:Side){
 const s=t.overall,v=t.venue;
 return [
 {value:s.n,format:"count"},
 {value:avg(s.wins*3+s.draws,s.n),format:"avg"},
 {value:avg(v.wins*3+v.draws,v.n),format:"avg",sample:v.n},
 {value:avg(s.gf+s.ga,s.n),format:"avg"},
 {value:avg(s.gf,s.n),format:"avg"},
 {value:avg(s.ga,s.n),format:"avg"},
 {value:pct(s.btts,s.n),format:"pct"},
 {value:pct(s.over,s.n),format:"pct"},
 {value:pct(s.under,s.n),format:"pct"},
 {value:pct(s.over15,s.n),format:"pct"},
 {value:pct(s.over35,s.n),format:"pct"},
 {value:pct(s.halfGoal,s.halfSample),format:"pct"},
 {value:pct(s.clean,s.n),format:"pct"},
 ] as {value:number|null;format:string;sample?:number}[];
}
const labels=["Matches","Points / match","Venue points / match","Total goals / match","Goals scored / match","Goals conceded / match","BTTS","Over 2.5","Under 2.5","Over 1.5","Over 3.5","First-half goal","Clean sheets"];
function display(v:ReturnType<typeof values>[number]){
 if(v.value===null)return "—";
 return (v.format==="count"?String(v.value):v.format==="pct"?v.value.toFixed(1)+"%":v.value.toFixed(2))+(v.sample!==undefined?" ("+v.sample+")":"");
}
function Form({form}:{form:string[]}){
 return <span className={styles.form} aria-label={form.length?"Recent form, oldest to newest: "+form.join(", "):"No form available"}>{form.length?form.map((r,i)=><span key={i} className={r==="W"?styles.win:r==="L"?styles.loss:styles.draw}>{r}</span>):"—"}</span>
}
export function ProfileLoading(){return <p className={styles.note} role="status">Loading pre-match team statistics…</p>}
export default async function PreMatchProfile({pick}:{pick:Pick<PublicFreePick,"fixtureId"|"kickoffAt"|"publishedAt"|"home"|"away">}){
 const data=await getFreePickProfile(pick).catch(()=>null);
 return <details className={styles.panel} open>
 <summary>Pre-match team statistics <span className={styles.indicator} aria-hidden="true"/></summary>
 {data?<><p className={styles.note}>{data.basis}</p>
 <table className={styles.table}><thead><tr><th scope="col">{pick.home}</th><th scope="col">Metric</th><th scope="col">{pick.away}</th></tr></thead><tbody>
 {labels.map((label,i)=>{const a=values(data.home)[i],b=values(data.away)[i];return <tr key={label}><td>{display(a)}</td><th scope="row">{label}</th><td>{display(b)}</td></tr>})}
 <tr><td><Form form={data.home.form}/></td><th scope="row">Last 5</th><td><Form form={data.away.form}/></td></tr>
 </tbody></table>
 <p className={styles.note}>First-half samples: {data.home.overall.halfSample} / {data.away.overall.halfSample}. Venue = home team at home / away team away. Form: oldest to newest.</p>
 <p className={styles.note}>Historical comparison from API-Football, reconstructed from completed matches before publication and kickoff (with a three-hour completion buffer). Separate from the original prediction model and its stored publication-time data. Missing statistics appear as —.</p></>:<p className={styles.note}>Additional historical statistics are temporarily unavailable. The original published pick and its analysis remain unchanged.</p>}
 </details>;
}
